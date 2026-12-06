const Question = require('../../models/Question');
const QuestionSet = require('../../models/QuestionSet');
const Subject = require('../../models/Subject');
const AppError = require('../../utils/AppError');
const { paginationMeta, paginationWindow } = require('../../utils/pagination');

const populateRefs = [
  { path: 'subjectId', select: 'name code' },
  { path: 'createdBy', select: 'name email' },
  { path: 'updatedBy', select: 'name email' },
];

async function validateRelations(instituteId, input) {
  const checks = [];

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

  if (input.questionIds?.length) {
    checks.push(
      Question.countDocuments({
        _id: { $in: input.questionIds },
        instituteId,
        isDeleted: false,
        ...(input.subjectId && { subjectId: input.subjectId }),
      }).then((count) => {
        if (count !== input.questionIds.length)
          throw new AppError(
            'One or more questions were not found or do not belong to this subject.',
            400,
            'INVALID_QUESTION',
          );
      }),
    );
  }

  await Promise.all(checks);
}

function safeQuestionSet(set) {
  const obj = set.toJSON ? set.toJSON() : set;
  return obj;
}

async function list(instituteId, query) {
  const { page, limit, subjectId, chapterId, search, _teacherSubjectIds } = query;
  const { skip } = paginationWindow(page, limit);

  const allowedSubjectIds = _teacherSubjectIds
    ? _teacherSubjectIds.filter((id) => !subjectId || String(id) === String(subjectId))
    : null;
  const filter = {
    instituteId,
    isDeleted: false,
    ...(allowedSubjectIds ? { subjectId: { $in: allowedSubjectIds } } : subjectId && { subjectId }),
    ...(search && { name: { $regex: search, $options: 'i' } }),
  };

  if (chapterId) {
    const chapterQuestionIds = await Question.find({
      instituteId,
      chapterId,
      ...(subjectId && { subjectId }),
      isDeleted: false,
    }).distinct('_id');
    filter.questionIds = { $in: chapterQuestionIds };
  }

  const [sets, total] = await Promise.all([
    QuestionSet.find(filter)
      .select('-questionIds -isDeleted -deletedAt -__v')
      .populate(populateRefs)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    QuestionSet.countDocuments(filter),
  ]);

  return { data: sets, pagination: paginationMeta(page, limit, total) };
}

async function getById(instituteId, id) {
  const set = await QuestionSet.findOne({
    _id: id,
    instituteId,
    isDeleted: false,
  })
    .populate(populateRefs)
    .lean();

  if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');

  return set;
}

async function create(instituteId, userId, input) {
  await validateRelations(instituteId, input);

  const set = await QuestionSet.create({
    ...input,
    totalQuestions: input.questionIds.length,
    instituteId,
    createdBy: userId,
    updatedBy: userId,
  });

  await set.populate(populateRefs);
  return safeQuestionSet(set);
}

async function update(instituteId, userId, id, input) {
  const set = await QuestionSet.findOne({
    _id: id,
    instituteId,
    isDeleted: false,
  });

  if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');

  await validateRelations(instituteId, {
    ...input,
    subjectId: input.subjectId || set.subjectId,
  });

  Object.assign(set, input, {
    updatedBy: userId,
    ...(input.questionIds && { totalQuestions: input.questionIds.length }),
  });

  await set.save();
  await set.populate(populateRefs);
  return safeQuestionSet(set);
}

async function remove(instituteId, userId, id) {
  const set = await QuestionSet.findOne({
    _id: id,
    instituteId,
    isDeleted: false,
  });

  if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');

  set.isDeleted = true;
  set.deletedAt = new Date();
  set.updatedBy = userId;
  await set.save();
}

async function teacherSubjectIds(instituteId, teacherId) {
  return Subject.find({ instituteId, teacherIds: teacherId, isActive: true, isDeleted: false }).distinct('_id');
}

async function assertTeacherSetAccess(instituteId, teacherId, set) {
  const subjectIds = await teacherSubjectIds(instituteId, teacherId);
  if (!subjectIds.some((id) => String(id) === String(set.subjectId))) {
    throw new AppError('You are not assigned to this subject.', 403, 'RESOURCE_ACCESS_DENIED');
  }
  const count = await Question.countDocuments({
    _id: { $in: set.questionIds || [] },
    instituteId,
    subjectId: { $in: subjectIds },
    isDeleted: false,
  });
  if (count !== (set.questionIds || []).length) {
    throw new AppError('One or more questions are outside your assigned subjects.', 403, 'RESOURCE_ACCESS_DENIED');
  }
}

async function listForTeacher(instituteId, teacherId, query) {
  const subjectIds = await teacherSubjectIds(instituteId, teacherId);
  return list(instituteId, { ...query, _teacherSubjectIds: subjectIds });
}

async function getForTeacher(instituteId, teacherId, id) {
  const set = await getById(instituteId, id);
  await assertTeacherSetAccess(instituteId, teacherId, set);
  return set;
}

async function createForTeacher(instituteId, teacherId, input) {
  await assertTeacherSetAccess(instituteId, teacherId, input);
  return create(instituteId, teacherId, input);
}

async function updateForTeacher(instituteId, teacherId, id, input) {
  const set = await QuestionSet.findOne({ _id: id, instituteId, isDeleted: false }).lean();
  if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');
  if (String(set.createdBy) !== String(teacherId)) throw new AppError('You can only update your own question sets.', 403, 'RESOURCE_ACCESS_DENIED');
  await assertTeacherSetAccess(instituteId, teacherId, { ...set, ...input, subjectId: input.subjectId || set.subjectId, questionIds: input.questionIds || set.questionIds });
  return update(instituteId, teacherId, id, input);
}

async function removeForTeacher(instituteId, teacherId, id) {
  const set = await QuestionSet.findOne({ _id: id, instituteId, isDeleted: false }).select('createdBy');
  if (!set) throw new AppError('Question set not found.', 404, 'NOT_FOUND');
  if (String(set.createdBy) !== String(teacherId)) throw new AppError('You can only delete your own question sets.', 403, 'RESOURCE_ACCESS_DENIED');
  return remove(instituteId, teacherId, id);
}

module.exports = { create, createForTeacher, getById, getForTeacher, list, listForTeacher, remove, removeForTeacher, update, updateForTeacher };
