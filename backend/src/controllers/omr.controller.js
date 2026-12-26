const OMRService = require('../services/omr.service');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

/**
 * Get OMR upload signature for Cloudinary
 */
exports.getOMRUploadSignature = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const { _id: studentId, instituteId } = req.user;

  const signature = await OMRService.getOMRUploadSignature(examId, studentId, instituteId);

  res.json({
    success: true,
    data: signature,
  });
});

/**
 * Submit OMR sheet for processing
 */
exports.submitOMRSheet = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const { imageUrl } = req.body;
  const { _id: studentId, instituteId } = req.user;

  if (!imageUrl) {
    throw new AppError('Image URL is required', 400);
  }

  const result = await OMRService.submitOMRSheet(examId, studentId, instituteId, imageUrl);

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Get OMR attempt details
 */
exports.getOMRAttempt = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const { _id: studentId } = req.user;

  const ExamAttempt = require('../models/ExamAttempt');

  const attempt = await ExamAttempt.findOne({
    examId,
    studentId,
    status: { $in: ['omr_submitted', 'submitted'] },
  }).select('-answers');

  if (!attempt) {
    throw new AppError('No OMR attempt found', 404);
  }

  res.json({
    success: true,
    data: {
      attemptId: attempt._id,
      omrImageUrl: attempt.omrImageUrl,
      rollNumber: attempt.omrRollNumber,
      rollNumberDigits: attempt.omrRollNumberDigits,
      omrSubmittedAt: attempt.omrSubmittedAt,
      correct: attempt.correct,
      wrong: attempt.wrong,
      unanswered: attempt.unanswered,
      obtainedMarks: attempt.obtainedMarks,
      totalMarks: attempt.totalMarks,
      percentage: attempt.percentage,
    },
  });
});
