const Batch = require('../../models/Batch');
const Exam = require('../../models/Exam');
const Question = require('../../models/Question');
const QuestionSet = require('../../models/QuestionSet');
const Subject = require('../../models/Subject');
const User = require('../../models/User');
const AppError = require('../../utils/AppError');
const { paginationMeta, paginationWindow } = require('../../utils/pagination');
const { ROLES } = require('../../constants/roles');

const populateRefs = [
  { path: 'batchId', select: 'name code' },
  { path: 'subjectId', select: 'name code' },
  { path: 'questionSetId', select: 'name totalQuestions' },
  { path: 'questionSetIds', select: 'name totalQuestions subjectId' },
  { path: 'teacherIds', select: 'name email' },
];

async function validateRelations(instituteId, input) {
  const checks = [];

  if (input.batchId) {
    checks.push(
      Batch.exists({ _id: input.batchId, instituteId, isDeleted: false }).then(
        (exists) => {
          if (!exists)
            throw new AppError('Batch not found.', 400, 'INVALID_BATCH');
        },
      ),
    );
  }

  if (input.subjectId) {
    checks.push(
      Subject.exists({
        _id: input.subjectId,
        instituteId,
        isDeleted: false,
      }).then((exists) => {
        if (!exists)
          throw new AppError('Subject not found.', 400, 'INVALID_SUBJECT');
      }),
    );
  }

  if (input.teacherIds?.length) {
    checks.push(
      User.countDocuments({
        _id: { $in: input.teacherIds },
        instituteId,
        role: ROLES.TEACHER,
        isDeleted: false,
      }).then((count) => {
        if (count !== input.teacherIds.length)
          throw new AppError(
            'One or more teachers not found.',
            400,
            'INVALID_TEACHER',
          );
      }),
    );
  }

  const questionSetIds = [
    ...(input.questionSetId ? [input.questionSetId] : []),
    ...(input.questionSetIds || []),
  ].map(String).filter((id, index, ids) => ids.indexOf(id) === index);

  if (questionSetIds.length) {
    checks.push(
      QuestionSet.countDocuments({
        _id: { $in: questionSetIds },
        instituteId,
        isDeleted: false,
      }).then((count) => {
        if (count !== questionSetIds.length)
          throw new AppError(
            'One or more question sets were not found.',
            400,
            'INVALID_QUESTION_SET',
          );
      }),
    );
  }

  if (input.questionIds?.length) {
    checks.push(
      Question.countDocuments({
        _id: { $in: input.questionIds },
        instituteId,
        isDeleted: false,
      }).then((count) => {
        if (count !== input.questionIds.length)
          throw new AppError(
            'One or more selected questions were not found.',
            400,
            'INVALID_QUESTION',
          );
      }),
    );
  }

  await Promise.all(checks);
}

function safeExam(exam) {
  const obj = exam.toJSON ? exam.toJSON() : exam;
  return obj;
}

async function list(instituteId, query) {
  const { page, limit, status, batchId, subjectId } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = {
    instituteId,
    isDeleted: false,
    ...(status && { status }),
    ...(batchId && { batchId }),
    ...(subjectId && { subjectId }),
  };

  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .select('-questions -isDeleted -deletedAt -__v')
      .populate(populateRefs)
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Exam.countDocuments(filter),
  ]);

  return { data: exams, pagination: paginationMeta(page, limit, total) };
}

async function getById(instituteId, id) {
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false })
    .populate(populateRefs)
    .lean();

  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  // Strip correctOptionIndex from snapshot questions
  if (exam.questions) {
    exam.questions = exam.questions.map((q) => {
      const copy = { ...q };
      delete copy.correctOptionIndex;
      return copy;
    });
  }

  return exam;
}

async function create(instituteId, userId, input) {
  await validateRelations(instituteId, input);
  const questionSetIds = input.questionSetIds?.length
    ? input.questionSetIds
    : [input.questionSetId];

  const exam = await Exam.create({
    ...input,
    questionSetId: input.questionSetId || questionSetIds[0],
    questionSetIds,
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  });

  await exam.populate(populateRefs);
  return safeExam(exam);
}

async function update(instituteId, userId, id, input) {
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false });
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  if (exam.status === 'published')
    throw new AppError(
      'Published exams cannot be edited. Unpublish first.',
      409,
      'EXAM_PUBLISHED',
    );

  await validateRelations(instituteId, input);
  Object.assign(exam, input, { updatedBy: userId });
  await exam.save();
  await exam.populate(populateRefs);
  return safeExam(exam);
}

async function publish(instituteId, userId, id, notifyStudents = true) {
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false });
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  if (exam.status === 'published')
    throw new AppError('Exam is already published.', 409, 'ALREADY_PUBLISHED');
  const questionSetIds = exam.questionSetIds?.length
    ? exam.questionSetIds
    : (exam.questionSetId ? [exam.questionSetId] : []);
  if (!questionSetIds.length && !exam.questionIds?.length)
    throw new AppError(
      'Assign a question set before publishing.',
      400,
      'NO_QUESTION_SET',
    );

  // Fetch question set and its questions
  const questionSets = questionSetIds.length
    ? await QuestionSet.find({
      _id: { $in: questionSetIds },
      instituteId,
      isDeleted: false,
    }).lean()
    : [];

  if (questionSets.length !== questionSetIds.length)
    throw new AppError('Question set not found.', 400, 'INVALID_QUESTION_SET');

  const orderedQuestionIds = exam.questionIds?.length
    ? exam.questionIds
    : questionSetIds.length
      ? questionSetIds.flatMap((setId) =>
        questionSets.find((set) => String(set._id) === String(setId))?.questionIds || [],
      )
      : [];
  const uniqueQuestionIds = [...new Map(orderedQuestionIds.map((id) => [String(id), id])).values()];

  // Snapshot questions at publish time
  const questions = await Question.find({
    _id: { $in: uniqueQuestionIds },
    instituteId,
    isDeleted: false,
  })
    .select('content options correctOptionIndex topic difficulty subjectId chapterId')
    .lean();

  if (questions.length !== uniqueQuestionIds.length)
    throw new AppError(
      'One or more questions in the set were deleted. Update the question set.',
      400,
      'INVALID_QUESTION',
    );

  if (exam.mode === 'offline') {
    if (questions.length !== 50) {
      throw new AppError(
        'The Mahapatra OMR sheet requires exactly 50 questions.',
        400,
        'INVALID_OMR_QUESTION_COUNT',
      );
    }
    if (exam.omrAnswerKey.length !== questions.length) {
      throw new AppError(
        'The OMR answer key must contain one answer for every question.',
        400,
        'INVALID_OMR_ANSWER_KEY',
      );
    }
    if (!exam.omrSubmissionDeadline) {
      throw new AppError(
        'Set an OMR submission deadline before publishing.',
        400,
        'MISSING_OMR_DEADLINE',
      );
    }
  }

  exam.questions = questions.map((q) => ({
    questionId: q._id,
    content: q.content,
    options: q.options.map((opt) => ({ _id: opt._id, content: opt.content })),
    correctOptionIndex: q.correctOptionIndex,
    topic: q.topic,
    difficulty: q.difficulty,
    subjectId: q.subjectId,
    chapterId: q.chapterId,
  }));

  exam.status = 'published';
  exam.publishedAt = new Date();
  exam.publishedBy = userId;
  exam.updatedBy = userId;
  await exam.save();
  if (notifyStudents) await require("../publicationNotifications.service").publish(exam, "examPublished");
  await exam.populate(populateRefs);
  return safeExam(exam);
}

async function unpublish(instituteId, userId, id) {
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false });
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  if (exam.status !== 'published')
    throw new AppError('Exam is not published.', 409, 'NOT_PUBLISHED');

  exam.status = 'draft';
  exam.questions = [];
  exam.updatedBy = userId;
  await exam.save();
  await exam.populate(populateRefs);
  return safeExam(exam);
}

async function remove(instituteId, userId, id) {
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false });
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  if (exam.status === 'published')
    throw new AppError(
      'Unpublish the exam before deleting it.',
      409,
      'EXAM_PUBLISHED',
    );

  exam.isDeleted = true;
  exam.deletedAt = new Date();
  exam.updatedBy = userId;
  await exam.save();
}

async function duplicate(instituteId, userId, id, input) {
  const originalExam = await Exam.findOne({ _id: id, instituteId, isDeleted: false });
  if (!originalExam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  await validateRelations(instituteId, { batchId: input.batchId ?? originalExam.batchId });

  const newExam = await Exam.create({
    name: input.name,
    examType: originalExam.examType,
    academicSession: originalExam.academicSession,
    batchId: input.batchId ?? originalExam.batchId,
    subjectId: originalExam.subjectId,
    teacherIds: originalExam.teacherIds,
    questionSetId: originalExam.questionSetId,
    questionSetIds: originalExam.questionSetIds?.length
      ? originalExam.questionSetIds
      : [originalExam.questionSetId],
    questionIds: originalExam.questionIds ?? [],
    durationMinutes: input.durationMinutes ?? originalExam.durationMinutes,
    startTime: input.startTime,
    endTime: input.endTime,
    totalMarks: input.totalMarks ?? originalExam.totalMarks,
    marksPerQuestion: input.marksPerQuestion ?? originalExam.marksPerQuestion,
    negativeMarking: input.negativeMarking ?? originalExam.negativeMarking,
    negativeMarks: input.negativeMarks ?? originalExam.negativeMarks,
    instructions: input.instructions ?? originalExam.instructions,
    status: 'draft',
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  });

  await newExam.populate(populateRefs);
  return safeExam(newExam);
}

module.exports = { create, duplicate, getById, list, publish, remove, unpublish, update };
