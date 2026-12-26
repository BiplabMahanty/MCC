const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const ExamAttempt = require('../models/ExamAttempt');
const Exam = require('../models/Exam');
const Result = require('../models/Result');
const AppError = require('../utils/AppError');

const OMR_SERVICE_URL = process.env.OMR_SERVICE_URL || 'http://localhost:5000';

class OMRService {
  /**
   * Submit OMR sheet image for processing
   */
  static async submitOMRSheet(examId, studentId, instituteId, imageUrl) {
      // Fetch exam to get answer key and question count
      const exam = await Exam.findOne({
        _id: examId,
        instituteId,
        mode: 'offline',
        isDeleted: false,
      });

      if (!exam) {
        throw new AppError('Exam not found or is not an offline exam', 404);
      }

      if (!exam.omrAnswerKey || exam.omrAnswerKey.length === 0) {
        throw new AppError('Exam answer key not configured', 400);
      }

      if (exam.omrAnswerKey.length !== 50) {
        throw new AppError('Mahapatra OMR sheet requires exactly 50 answers', 400);
      }

      // Check if submission deadline passed
      if (exam.omrSubmissionDeadline && new Date() > exam.omrSubmissionDeadline) {
        throw new AppError('OMR submission deadline has passed', 400);
      }

      // Call Python OMR service
      const omrResult = await this._callOMRProcessor(imageUrl, exam.omrAnswerKey.length);

      if (!omrResult.success) {
        throw new AppError(`OMR processing failed: ${omrResult.error}`, 400);
      }

      // Get or create exam attempt
      let attempt = await ExamAttempt.findOne({
        examId,
        studentId,
        status: { $in: ['in_progress', 'omr_submitted'] },
      });

      if (!attempt) {
        attempt = new ExamAttempt({
          instituteId,
          examId,
          studentId,
          startedAt: new Date(),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          status: 'omr_submitted',
        });
      }

      // Store OMR data
      attempt.omrImageUrl = imageUrl;
      attempt.omrDetectedAnswers = omrResult.answers;
      attempt.omrConfidenceScores = omrResult.confidence_scores;
      attempt.omrRollNumber = omrResult.roll_number || null;
      attempt.omrRollNumberDigits = omrResult.roll_number_digits || [];
      attempt.omrSubmittedAt = new Date();
      attempt.status = 'omr_submitted';

      // Calculate score
      const scoreData = this._calculateScore(
        omrResult.answers,
        exam.omrAnswerKey,
        exam.marksPerQuestion,
        exam.negativeMarking,
        exam.negativeMarks,
        exam.totalMarks,
      );

      attempt.totalQuestions = exam.omrAnswerKey.length;
      attempt.attempted = scoreData.attempted;
      attempt.correct = scoreData.correct;
      attempt.wrong = scoreData.wrong;
      attempt.unanswered = scoreData.unanswered;
      attempt.obtainedMarks = scoreData.obtainedMarks;
      attempt.totalMarks = exam.totalMarks;
      attempt.percentage = scoreData.percentage;

      await attempt.save();

      // Upsert so a retried submission updates the same result instead of
      // violating the unique attempt/student result indexes.
      const result = await Result.findOneAndUpdate(
        { attemptId: attempt._id },
        {
          instituteId,
          examId,
          attemptId: attempt._id,
          studentId,
          totalQuestions: exam.omrAnswerKey.length,
          attempted: scoreData.attempted,
          correct: scoreData.correct,
          wrong: scoreData.wrong,
          unanswered: scoreData.unanswered,
          obtainedMarks: scoreData.obtainedMarks,
          totalMarks: exam.totalMarks,
          percentage: scoreData.percentage,
          grade: Result.calcGrade(scoreData.percentage),
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );

      return {
        attemptId: attempt._id,
        resultId: result._id,
        score: scoreData.obtainedMarks,
        totalMarks: exam.totalMarks,
        percentage: scoreData.percentage,
        grade: result.grade,
        correct: scoreData.correct,
        wrong: scoreData.wrong,
        unanswered: scoreData.unanswered,
        rollNumber: omrResult.roll_number || null,
        confidenceScores: omrResult.confidence_scores,
      };
  }

  /**
   * Upload OMR image to Cloudinary and get signed URL
   */
  static async getOMRUploadSignature(examId, studentId, instituteId) {
    try {
      const exam = await Exam.findOne({
        _id: examId,
        instituteId,
        mode: 'offline',
        isDeleted: false,
      }).select('mode omrSubmissionDeadline');
      if (!exam) {
        throw new AppError('Exam not found or is not an offline exam', 404);
      }
      if (exam.omrSubmissionDeadline && new Date() > exam.omrSubmissionDeadline) {
        throw new AppError('OMR submission deadline has passed', 400);
      }
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = `omr-sheets/${instituteId}/${examId}`;

      const signature = cloudinary.utils.api_sign_request(
        {
          timestamp,
          folder,
          resource_type: 'image',
          type: 'upload',
        },
        process.env.CLOUDINARY_API_SECRET,
      );

      return {
        timestamp,
        signature,
        apiKey: process.env.CLOUDINARY_API_KEY,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
        folder,
        uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to generate upload signature', 500);
    }
  }

  /**
   * Call Python OMR processor service
   */
  static async _callOMRProcessor(imageUrl, questionsCount) {
    try {
      const response = await axios.post(`${OMR_SERVICE_URL}/api/omr/process`, {
        image_url: imageUrl,
        questions_count: questionsCount,
        options_per_question: 4,
        template: 'mahapatra_50',
      });

      return response.data;
    } catch {
      throw new AppError('Failed to process OMR sheet', 500, 'OMR_PROCESSING_FAILED');
    }
  }

  /**
   * Calculate score from detected answers
   */
  static _calculateScore(
    detectedAnswers,
    answerKey,
    marksPerQuestion,
    negativeMarking,
    negativeMarks,
    totalMarks,
  ) {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let obtainedMarks = 0;

    for (let i = 0; i < answerKey.length; i++) {
      const studentAnswer = detectedAnswers[i];
      const correctAnswer = answerKey[i];

      if (studentAnswer === -1) {
        unanswered++;
      } else if (studentAnswer === correctAnswer) {
        correct++;
        obtainedMarks += marksPerQuestion;
      } else {
        wrong++;
        if (negativeMarking) {
          obtainedMarks -= negativeMarks;
        }
      }
    }

    // Ensure marks don't go negative
    obtainedMarks = Math.max(0, obtainedMarks);
    obtainedMarks = Math.min(obtainedMarks, totalMarks);

    const percentage = (obtainedMarks / totalMarks) * 100;

    return {
      correct,
      wrong,
      unanswered,
      attempted: correct + wrong,
      obtainedMarks,
      percentage,
    };
  }
}

module.exports = OMRService;
