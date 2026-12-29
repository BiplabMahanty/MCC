const Question = require('../models/Question');
const Chapter = require('../models/Chapter');
const Subject = require('../models/Subject');
const QuestionSet = require('../models/QuestionSet');
const AppError = require('../utils/AppError');
const { paginationMeta, paginationWindow } = require('../utils/pagination');
const uploadsService = require('./uploads.service');

const writableFields = [
  'subjectId',
  'chapterId',
  'topic',
  'difficulty',
  'content',
  'options',
  'correctOptionIndex',
  'isActive',
];

function ownedInput(input) {
  return Object.fromEntries(
    writableFields
      .filter((field) => Object.prototype.hasOwnProperty.call(input, field))
      .map((field) => [field, input[field]]),
  );
}

function imageBlocks(question) {
  return [
    ...(question.content || []),
    ...(question.options || []).flatMap((option) => option.content || []),
  ].filter((block) => block.type === 'image');
}

async function validateImages(instituteId, question) {
  const images = imageBlocks(question);
  if (images.length === 0) {
    return;
  }

  if (!uploadsService.storageConfigured()) {
    throw new AppError(
      'Object storage is not configured.',
      503,
      'STORAGE_NOT_CONFIGURED',
    );
  }

  const prefix = `institutes/${instituteId}/questions/`;

  if (images.some((image) => !image.storageKey.startsWith(prefix))) {
    throw new AppError(
      'Question images must belong to the authenticated institute.',
      400,
      'INVALID_IMAGE',
    );
  }

  await Promise.all(
    images.map((image) => uploadsService.verifyQuestionImage(image)),
  );
}

async function validateSubject(instituteId, subjectId) {
  const subject = await Subject.exists({
    _id: subjectId,
    instituteId,
    isActive: true,
    isDeleted: false,
  });

  if (!subject) {
    throw new AppError('Active subject not found.', 400, 'INVALID_SUBJECT');
  }
}

async function validateChapter(instituteId, subjectId, chapterId) {
  if (!chapterId) return;
  const chapter = await Chapter.exists({
    _id: chapterId,
    subjectId,
    instituteId,
    isActive: true,
    isDeleted: false,
  });
  if (!chapter) throw new AppError('Active chapter does not belong to the selected subject.', 400, 'INVALID_CHAPTER');
}

function listFilter(instituteId, query, allowedSubjectIds) {
  const filter = {
    instituteId,
    isDeleted: false,
    ...(query.isActive !== undefined && { isActive: query.isActive }),
    ...(query.subjectId && { subjectId: query.subjectId }),
    ...(query.chapterId && { chapterId: query.chapterId }),
    ...(query.difficulty && { difficulty: query.difficulty }),
    ...(query.topic && {
      topic: {
        $regex: `^${query.topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        $options: 'i',
      },
    }),
    ...(query.search && { $text: { $search: query.search } }),
  };

  if (allowedSubjectIds) {
    filter.subjectId = query.subjectId
      ? { $eq: query.subjectId, $in: allowedSubjectIds }
      : { $in: allowedSubjectIds };
    filter.isActive = true;
  }

  return filter;
}

function summary(question) {
  const previewBlock = question.content.find((block) =>
    ['text', 'formula', 'image', 'table'].includes(block.type),
  );
  const preview =
    previewBlock?.value ||
    previewBlock?.alt ||
    previewBlock?.caption ||
    'Question';
  return {
    _id: question._id,
    subjectId: question.subjectId,
    topic: question.topic,
    chapterId: question.chapterId,
    difficulty: question.difficulty,
    isActive: question.isActive,
    updatedAt: question.updatedAt,
    preview,
  };
}

async function list(instituteId, query, allowedSubjectIds) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = listFilter(instituteId, query, allowedSubjectIds);
  if (query.questionSetId) {
    const set = await QuestionSet.findOne({
      _id: query.questionSetId,
      instituteId,
      isDeleted: false,
    })
      .select('questionIds')
      .lean();
    if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');
    filter._id = { $in: set.questionIds };
  }
  const [questions, total] = await Promise.all([
    Question.find(filter)
      .select('subjectId chapterId topic difficulty content isActive updatedAt')
      .populate({ path: 'subjectId', select: 'name code' })
      .populate({ path: 'chapterId', select: 'name code subjectId' })
      // Keep pagination stable when multiple questions have the same timestamp.
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Question.countDocuments(filter),
  ]);

  return {
    data: questions.map(summary),
    pagination: paginationMeta(page, limit, total),
  };
}

async function getById(instituteId, id, allowedSubjectIds) {
  const question = await Question.findOne({
    _id: id,
    instituteId,
    isDeleted: false,
    ...(allowedSubjectIds && {
      subjectId: { $in: allowedSubjectIds },
      isActive: true,
    }),
  })
    .select('-searchText -isDeleted -deletedAt -__v')
    .populate({ path: 'subjectId', select: 'name code' })
    .populate({ path: 'chapterId', select: 'name code subjectId' })
    .lean();

  if (!question) {
    throw new AppError('Question not found.', 404, 'NOT_FOUND');
  }

  return question;
}

async function create(instituteId, userId, input) {
  await validateSubject(instituteId, input.subjectId);
  await validateChapter(instituteId, input.subjectId, input.chapterId);
  await validateImages(instituteId, input);
  const question = await Question.create({
    ...ownedInput(input),
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  });
  await question.populate({ path: 'subjectId', select: 'name code' });
  await question.populate({ path: 'chapterId', select: 'name code subjectId' });
  return question.toJSON();
}

async function createBulk(instituteId, userId, questions) {
  const validationErrors = [];
  
  // Validate all subjects and chapters
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    try {
      await validateSubject(instituteId, q.subjectId);
      await validateChapter(instituteId, q.subjectId, q.chapterId);
    } catch (error) {
      validationErrors.push({
        index: i,
        topic: q.topic,
        error: error.message,
      });
    }
  }

  if (validationErrors.length > 0) {
    const error = new AppError(
      `Validation failed for ${validationErrors.length} question(s).`,
      400,
      'BULK_VALIDATION_ERROR',
    );
    error.details = validationErrors;
    throw error;
  }

  // Validate images
  await Promise.all(
    questions.map((q) => validateImages(instituteId, q)),
  );

  const docs = questions.map((q) => ({
    ...ownedInput(q),
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  }));

  const created = await Question.insertMany(docs);
  await Question.populate(created, { path: 'subjectId', select: 'name code' });
  await Question.populate(created, { path: 'chapterId', select: 'name code subjectId' });
  return created.map((q) => q.toJSON());
}

async function update(instituteId, userId, id, input) {
  const question = await Question.findOne({
    _id: id,
    instituteId,
    isDeleted: false,
  });

  if (!question) {
    throw new AppError('Question not found.', 404, 'NOT_FOUND');
  }

  if (input.subjectId) {
    await validateSubject(instituteId, input.subjectId);
  }

  if (input.chapterId) {
    await validateChapter(
      instituteId,
      input.subjectId || question.subjectId,
      input.chapterId,
    );
  }

  const next = {
    content: input.content || question.content,
    options: input.options || question.options,
  };
  const nextCorrectOptionIndex = Object.prototype.hasOwnProperty.call(
    input,
    'correctOptionIndex',
  )
    ? input.correctOptionIndex
    : question.correctOptionIndex;

  if (nextCorrectOptionIndex >= next.options.length) {
    throw new AppError('Validation failed.', 400, 'VALIDATION_ERROR', [
      {
        field: 'correctOptionIndex',
        message: 'Correct option must reference an existing option.',
      },
    ]);
  }

  await validateImages(instituteId, next);
  Object.assign(question, ownedInput(input), { updatedBy: userId });
  await question.save();
  await question.populate({ path: 'subjectId', select: 'name code' });
  await question.populate({ path: 'chapterId', select: 'name code subjectId' });
  return question.toJSON();
}

async function remove(instituteId, id, userId) {
  const question = await Question.findOneAndUpdate(
    { _id: id, instituteId, isDeleted: false },
    {
      $set: {
        isActive: false,
        isDeleted: true,
        deletedAt: new Date(),
        updatedBy: userId,
      },
    },
  );

  if (!question) {
    throw new AppError('Question not found.', 404, 'NOT_FOUND');
  }
}

async function teacherSubjectIds(instituteId, teacherId) {
  return Subject.find({
    instituteId,
    teacherIds: teacherId,
    isActive: true,
    isDeleted: false,
  }).distinct('_id');
}

async function assertTeacherSubject(instituteId, teacherId, subjectId) {
  const allowed = await Subject.exists({
    _id: subjectId,
    instituteId,
    teacherIds: teacherId,
    isActive: true,
    isDeleted: false,
  });
  if (!allowed) throw new AppError('You are not assigned to this subject.', 403, 'RESOURCE_ACCESS_DENIED');
}

async function createForTeacher(instituteId, userId, input) {
  await assertTeacherSubject(instituteId, userId, input.subjectId);
  return create(instituteId, userId, input);
}

async function createBulkForTeacher(instituteId, userId, questions) {
  await Promise.all(questions.map((question) => assertTeacherSubject(instituteId, userId, question.subjectId)));
  return createBulk(instituteId, userId, questions);
}

async function updateForTeacher(instituteId, userId, id, input) {
  const question = await Question.findOne({ _id: id, instituteId, isDeleted: false }).select('subjectId createdBy');
  if (!question) throw new AppError('Question not found.', 404, 'NOT_FOUND');
  await assertTeacherSubject(instituteId, userId, input.subjectId || question.subjectId);
  return update(instituteId, userId, id, input);
}

async function removeForTeacher(instituteId, userId, id) {
  const question = await Question.findOne({ _id: id, instituteId, isDeleted: false }).select('subjectId createdBy');
  if (!question) throw new AppError('Question not found.', 404, 'NOT_FOUND');
  await assertTeacherSubject(instituteId, userId, question.subjectId);
  return remove(instituteId, id, userId);
}

async function listForTeacher(instituteId, teacherId, query) {
  return list(
    instituteId,
    query,
    await teacherSubjectIds(instituteId, teacherId),
  );
}

async function getForTeacher(instituteId, teacherId, id) {
  return getById(
    instituteId,
    id,
    await teacherSubjectIds(instituteId, teacherId),
  );
}

// A draft owns a stable question id. Retrying a commit can never insert it twice.
async function createFromAiDraft(instituteId, userId, draftId, input) {
  const existing = await Question.findOne({ _id: draftId, instituteId });
  if (existing) return existing;
  await validateSubject(instituteId, input.subjectId);
  await validateChapter(instituteId, input.subjectId, input.chapterId);
  await validateImages(instituteId, input);
  try {
    return await Question.create({ ...ownedInput(input), _id: draftId, instituteId, createdBy: userId, updatedBy: userId });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const saved = await Question.findOne({ _id: draftId, instituteId });
    if (!saved) throw error;
    return saved;
  }
}

module.exports = {
  createFromAiDraft,
  create,
  createBulkForTeacher,
  createForTeacher,
  createBulk,
  getById,
  getForTeacher,
  list,
  listForTeacher,
  remove,
  removeForTeacher,
  update,
  updateForTeacher,
};
