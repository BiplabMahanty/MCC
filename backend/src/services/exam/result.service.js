const ExamAttempt = require('../../models/ExamAttempt');
const Result = require('../../models/Result');
const Exam = require('../../models/Exam');
const AppError = require('../../utils/AppError');
const { calcGrade } = require('../../models/Result');
const { paginationMeta, paginationWindow } = require('../../utils/pagination');

/**
 * Called after submit/auto-submit. Creates or updates the Result document
 * and recalculates ranks for all submitted attempts of this exam.
 */
async function createOrUpdateResult(attempt) {
  const grade = calcGrade(attempt.percentage);

  await Result.findOneAndUpdate(
    { attemptId: attempt._id },
    {
      instituteId: attempt.instituteId,
      examId: attempt.examId,
      attemptId: attempt._id,
      studentId: attempt.studentId,
      totalQuestions: attempt.totalQuestions,
      attempted: attempt.attempted,
      correct: attempt.correct,
      wrong: attempt.wrong,
      unanswered: attempt.unanswered,
      obtainedMarks: attempt.obtainedMarks,
      totalMarks: attempt.totalMarks,
      percentage: attempt.percentage,
      grade,
    },
    { upsert: true, new: true },
  );

  await recalcRanks(attempt.examId);
}

async function recalcRanks(examId) {
  const results = await Result.find({ examId })
    .sort({ obtainedMarks: -1 })
    .lean();
  const bulk = results.map((r, i) => ({
    updateOne: {
      filter: { _id: r._id },
      update: { $set: { rank: i + 1 } },
    },
  }));
  if (bulk.length) await Result.bulkWrite(bulk);
}

// ── Admin ─────────────────────────────────────────────────────────────────────

async function listExamResults(examId, instituteId, query) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = { examId, instituteId };

  const [results, total, publishedCount] = await Promise.all([
    Result.find(filter)
      .populate({ path: 'studentId', select: 'name email studentProfile' })
      .sort({ rank: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Result.countDocuments(filter),
    Result.countDocuments({ ...filter, isPublished: true }),
  ]);

  return {
    data: results,
    pagination: paginationMeta(page, limit, total),
    meta: { resultsPublished: publishedCount > 0 },
  };
}

async function publishResults(examId, instituteId, adminId, notifyStudents = true) {
  const count = await Result.countDocuments({ examId, instituteId });
  if (count === 0)
    throw new AppError('No results to publish.', 400, 'NO_RESULTS');

  await Result.updateMany(
    { examId, instituteId },
    { isPublished: true, publishedAt: new Date(), publishedBy: adminId },
  );
  const exam = await require("../../models/Exam").findById(examId).lean();
  const recipients = await Result.find({ examId, instituteId, isPublished: true }).distinct("studentId");
  if (exam && notifyStudents) await require("../publicationNotifications.service").publish(exam, "resultPublished", recipients);
  return { published: count };
}

async function unpublishResults(examId, instituteId) {
  await Result.updateMany(
    { examId, instituteId },
    { isPublished: false, publishedAt: null, publishedBy: null },
  );
}

// ── Student ───────────────────────────────────────────────────────────────────

async function getStudentResult(studentId, instituteId, examId) {
  const result = await Result.findOne({
    examId,
    studentId,
    instituteId,
    isPublished: true,
  })
    .populate({
      path: 'examId',
      select: 'name examType academicSession totalMarks',
    })
    .lean();

  if (!result) throw new AppError('Result not available.', 404, 'NOT_FOUND');
  return result;
}

async function listStudentResults(studentId, instituteId, query) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = { studentId, instituteId, isPublished: true };

  const [results, total] = await Promise.all([
    Result.find(filter)
      .populate({
        path: 'examId',
        select: 'name examType academicSession startTime',
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Result.countDocuments(filter),
  ]);

  return { data: results, pagination: paginationMeta(page, limit, total) };
}

/**
 * Returns the published leaderboard for an exam, together with the logged-in
 * student's position. The exam list is limited to exams the student has
 * completed so the page always has a meaningful personal comparison.
 */
async function getStudentExamAnalysis(studentId, instituteId, examId) {
  const studentExamIds = await Result.find({
    studentId,
    instituteId,
    isPublished: true,
  }).distinct('examId');

  if (studentExamIds.length === 0) {
    return { exams: [], exam: null, leaderboard: [], me: null, totalStudents: 0 };
  }

  const exams = await Exam.find({
    _id: { $in: studentExamIds },
    instituteId,
    isDeleted: false,
  })
    .select('name examType academicSession startTime totalMarks')
    .sort({ startTime: -1 })
    .lean();

  const selectedExamId = examId && studentExamIds.some((id) => String(id) === String(examId))
    ? examId
    : exams[0]?._id;
  const selectedExam = exams.find((item) => String(item._id) === String(selectedExamId));

  if (!selectedExam) {
    return { exams, exam: null, leaderboard: [], me: null, totalStudents: 0 };
  }

  const leaderboard = await Result.find({
    examId: selectedExam._id,
    instituteId,
    isPublished: true,
  })
    .populate({ path: 'studentId', select: 'name studentProfile.studentCode' })
    .sort({ rank: 1, obtainedMarks: -1 })
    .lean();

  const me = leaderboard.find((row) => String(row.studentId?._id) === String(studentId)) ?? null;

  return {
    exams,
    exam: selectedExam,
    leaderboard,
    me,
    totalStudents: leaderboard.length,
  };
}

// ── Teacher ───────────────────────────────────────────────────────────────────

async function listTeacherExamResults(examId, instituteId, query) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = { examId, instituteId };

  const [results, total, publishedCount] = await Promise.all([
    Result.find(filter)
      .populate({ path: 'studentId', select: 'name email studentProfile' })
      .sort({ rank: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Result.countDocuments(filter),
    Result.countDocuments({ ...filter, isPublished: true }),
  ]);

  return {
    data: results,
    pagination: paginationMeta(page, limit, total),
    meta: { resultsPublished: publishedCount > 0 },
  };
}

// ── Attempt result (post-submit) ──────────────────────────────────────────────

async function getAttemptResult(attemptId, studentId) {
  const attempt = await ExamAttempt.findOne({
    _id: attemptId,
    studentId,
  }).lean();
  if (!attempt) throw new AppError('Attempt not found.', 404, 'NOT_FOUND');

  const result = await Result.findOne({ attemptId }).lean();
  return { attempt, result };
}

// ── Question-level review (post-submit only) ──────────────────────────────────

async function getAttemptReview(studentId, instituteId, examId) {
  const Exam = require('../../models/Exam');

  const attempt = await ExamAttempt.findOne({ examId, studentId, instituteId }).lean();
  if (!attempt) throw new AppError('Attempt not found.', 404, 'NOT_FOUND');
  if (attempt.status === 'in_progress')
    throw new AppError('Exam not yet submitted.', 400, 'NOT_SUBMITTED');

  // Check if result is published
  const result = await Result.findOne({ attemptId: attempt._id }).lean();
  if (!result || !result.isPublished)
    throw new AppError('Results not yet published.', 403, 'RESULTS_NOT_PUBLISHED');

  // Load exam with correctOptionIndex (bypassing toJSON transform)
  const exam = await Exam.findOne({ _id: examId, instituteId })
    .select('+questions.correctOptionIndex')
    .lean();
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  const answerMap = {};
  for (const a of attempt.answers) {
    answerMap[a.questionIndex] = a.selectedOptionIndex;
  }

  // Answers are stored by the question's shuffled position, while the exam
  // questions loaded here are in their original order.
  const shuffleMap = attempt.questionShuffleMap ?? [];

  const questions = exam.questions.map((q, i) => {
    const shuffledIndex = shuffleMap.length > 0 ? shuffleMap.indexOf(i) : i;
    const selected = answerMap[shuffledIndex] ?? null;
    const correct = q.correctOptionIndex;
    let verdict = 'unanswered';
    if (selected !== null) {
      verdict = selected === correct ? 'correct' : 'wrong';
    }
    return {
      index: i,
      content: q.content,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
      correctOptionIndex: correct,
      selectedOptionIndex: selected,
      verdict,
    };
  });

  return {
    examName: exam.name,
    totalQuestions: attempt.totalQuestions,
    correct: attempt.correct,
    wrong: attempt.wrong,
    unanswered: attempt.unanswered,
    obtainedMarks: attempt.obtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    questions,
  };
}

async function getTeacherStudentAnswerReview(teacherId, instituteId, examId, studentId) {
  const Exam = require('../../models/Exam');

  // Verify teacher has access to this exam
  const exam = await Exam.findOne({ _id: examId, instituteId })
    .select('+questions.correctOptionIndex')
    .lean();
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  const attempt = await ExamAttempt.findOne({ examId, studentId, instituteId }).lean();
  if (!attempt) throw new AppError('Attempt not found.', 404, 'NOT_FOUND');
  if (attempt.status === 'in_progress')
    throw new AppError('Exam not yet submitted.', 400, 'NOT_SUBMITTED');

  const answerMap = {};
  for (const a of attempt.answers) {
    answerMap[a.questionIndex] = a.selectedOptionIndex;
  }

  const shuffleMap = attempt.questionShuffleMap ?? [];

  const questions = exam.questions.map((q, i) => {
    const shuffledIndex = shuffleMap.length > 0 ? shuffleMap.indexOf(i) : i;
    const selected = answerMap[shuffledIndex] ?? null;
    const correct = q.correctOptionIndex;
    let verdict = 'unanswered';
    if (selected !== null) {
      verdict = selected === correct ? 'correct' : 'wrong';
    }
    return {
      index: i,
      content: q.content,
      options: q.options,
      topic: q.topic,
      difficulty: q.difficulty,
      correctOptionIndex: correct,
      selectedOptionIndex: selected,
      verdict,
    };
  });

  return {
    examName: exam.name,
    totalQuestions: attempt.totalQuestions,
    correct: attempt.correct,
    wrong: attempt.wrong,
    unanswered: attempt.unanswered,
    obtainedMarks: attempt.obtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    questions,
  };
}

module.exports = {
  createOrUpdateResult,
  getAttemptResult,
  getAttemptReview,
  getStudentExamAnalysis,
  getStudentResult,
  getTeacherStudentAnswerReview,
  listExamResults,
  listStudentResults,
  listTeacherExamResults,
  publishResults,
  recalcRanks,
  unpublishResults,
};
