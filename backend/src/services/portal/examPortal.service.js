const Batch = require('../../models/Batch');
const Exam = require('../../models/Exam');
const ExamAttempt = require('../../models/ExamAttempt');
const Subject = require('../../models/Subject');
const User = require('../../models/User');
const QuestionSet = require('../../models/QuestionSet');
const adminExamsService = require('../admin/exams.service');
const AppError = require('../../utils/AppError');
const { ROLES } = require('../../constants/roles');
const { paginationMeta, paginationWindow } = require('../../utils/pagination');

const examListSelect = '-questions -questionIds -isDeleted -deletedAt -__v';

const populateRefs = [
  { path: 'batchId', select: 'name code' },
  { path: 'subjectId', select: 'name code' },
  { path: 'questionSetIds', select: 'name totalQuestions subjectId' },
];

async function teacherManageAccess(userId, instituteId, input = {}) {
  const [batchIds, subjectIds] = await Promise.all([
    Batch.find({ instituteId, teacherIds: userId, isActive: true, isDeleted: false }).distinct('_id'),
    Subject.find({ instituteId, teacherIds: userId, isActive: true, isDeleted: false }).distinct('_id'),
  ]);
  if (input.batchId && !batchIds.some((id) => String(id) === String(input.batchId))) {
    throw new AppError('You are not assigned to this batch.', 403, 'RESOURCE_ACCESS_DENIED');
  }
  if (input.subjectId && !subjectIds.some((id) => String(id) === String(input.subjectId))) {
    throw new AppError('You are not assigned to this subject.', 403, 'RESOURCE_ACCESS_DENIED');
  }
  if (input.questionSetIds || input.questionSetId) {
    const ids = [...(input.questionSetIds || []), ...(input.questionSetId ? [input.questionSetId] : [])];
    const sets = await QuestionSet.find({ _id: { $in: ids }, instituteId, isDeleted: false }).select('subjectId createdBy').lean();
    if (sets.length !== new Set(ids.map(String)).size || sets.some((set) => !subjectIds.some((id) => String(id) === String(set.subjectId)))) {
      throw new AppError('One or more question sets are outside your assigned subjects.', 403, 'RESOURCE_ACCESS_DENIED');
    }
  }
  return { batchIds, subjectIds };
}

async function listTeacherManageExams(userId, instituteId, query) {
  const { page, limit, status, batchId, subjectId } = query;
  const { skip } = paginationWindow(page, limit);
  const { batchIds, subjectIds } = await teacherManageAccess(userId, instituteId, { batchId, subjectId });
  const filter = {
    instituteId,
    isDeleted: false,
    ...(status && { status }),
    ...(batchId && { batchId }),
    ...(subjectId && { subjectId }),
    $or: [{ createdBy: userId }, { teacherIds: userId }, { batchId: { $in: batchIds } }, { subjectId: { $in: subjectIds } }],
  };
  const [data, total] = await Promise.all([
    Exam.find(filter).select(examListSelect).populate(populateRefs).sort({ startTime: -1 }).skip(skip).limit(limit).lean(),
    Exam.countDocuments(filter),
  ]);
  return { data, pagination: paginationMeta(page, limit, total) };
}

async function getManageExam(userId, instituteId, id) {
  const { batchIds, subjectIds } = await teacherManageAccess(userId, instituteId);
  const exam = await Exam.findOne({ _id: id, instituteId, isDeleted: false, $or: [{ createdBy: userId }, { teacherIds: userId }, { batchId: { $in: batchIds } }, { subjectId: { $in: subjectIds } }] }).populate(populateRefs).lean();
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');
  return exam;
}

async function createTeacherExam(userId, instituteId, input) {
  await teacherManageAccess(userId, instituteId, input);
  return adminExamsService.create(instituteId, userId, { ...input, teacherIds: [...new Set([...(input.teacherIds || []), String(userId)])] });
}

async function updateTeacherExam(userId, instituteId, id, input) {
  const exam = await getManageExam(userId, instituteId, id);
  if (String(exam.createdBy) !== String(userId)) throw new AppError('You can only update exams you created.', 403, 'RESOURCE_ACCESS_DENIED');
  await teacherManageAccess(userId, instituteId, { ...exam, ...input });
  return adminExamsService.update(instituteId, userId, id, input);
}

async function publishTeacherExam(userId, instituteId, id, notifyStudents = true) {
  const exam = await getManageExam(userId, instituteId, id);
  return adminExamsService.publish(instituteId, userId, exam._id, notifyStudents);
}

async function unpublishTeacherExam(userId, instituteId, id) {
  const exam = await getManageExam(userId, instituteId, id);
  return adminExamsService.unpublish(instituteId, userId, exam._id);
}

async function removeTeacherExam(userId, instituteId, id) {
  const exam = await getManageExam(userId, instituteId, id);
  if (String(exam.createdBy) !== String(userId)) throw new AppError('You can only delete exams you created.', 403, 'RESOURCE_ACCESS_DENIED');
  return adminExamsService.remove(instituteId, userId, id);
}

// ── Teacher ──────────────────────────────────────────────────────────────────

async function teacherExamFilter(userId, instituteId) {
  const [batchIds, subjectIds] = await Promise.all([
    Batch.find({
      instituteId,
      teacherIds: userId,
      isActive: true,
      isDeleted: false,
    }).distinct('_id'),
    Subject.find({
      instituteId,
      teacherIds: userId,
      isActive: true,
      isDeleted: false,
    }).distinct('_id'),
  ]);

  return {
    instituteId,
    isDeleted: false,
    status: 'published',
    $or: [
      { batchId: { $in: batchIds } },
      { subjectId: { $in: subjectIds } },
      { teacherIds: userId },
    ],
  };
}

async function listTeacherExams(userId, instituteId, query) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const filter = await teacherExamFilter(userId, instituteId);

  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .select(examListSelect)
      .populate(populateRefs)
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Exam.countDocuments(filter),
  ]);

  return { data: exams, pagination: paginationMeta(page, limit, total) };
}

async function getTeacherExam(userId, instituteId, id) {
  const filter = await teacherExamFilter(userId, instituteId);
  filter._id = id;

  const exam = await Exam.findOne(filter).populate(populateRefs).lean();
  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  // Strip correct answers from snapshot
  if (exam.questions) {
    exam.questions = exam.questions.map((q) => {
      const copy = { ...q };
      delete copy.correctOptionIndex;
      return copy;
    });
  }

  return exam;
}

// ── Student ───────────────────────────────────────────────────────────────────

async function getStudentBatchAndSubjects(userId, instituteId) {
  const student = await User.findOne({
    _id: userId,
    instituteId,
    role: ROLES.STUDENT,
    isActive: true,
    isDeleted: false,
  })
    .select('studentProfile')
    .lean();

  if (!student) throw new AppError('Student not found.', 404, 'NOT_FOUND');

  const batchId = student.studentProfile?.batchId;
  if (!batchId) return { batchId: null, subjectIds: [] };

  const subjectIds = await Subject.find({
    instituteId,
    isActive: true,
    isDeleted: false,
  }).distinct('_id');

  return { batchId, subjectIds };
}

async function listStudentExams(userId, instituteId, query) {
  const { page, limit } = query;
  const { skip } = paginationWindow(page, limit);
  const { batchId } = await getStudentBatchAndSubjects(userId, instituteId);

  if (!batchId) {
    return { data: [], pagination: paginationMeta(page, limit, 0) };
  }

  const filter = {
    instituteId,
    batchId,
    isDeleted: false,
    status: 'published',
  };

  const [exams, total] = await Promise.all([
    Exam.find(filter)
      .select(examListSelect)
      .populate(populateRefs)
      .sort({ startTime: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Exam.countDocuments(filter),
  ]);

  // Attach attempt status for each exam
  const examIds = exams.map((e) => e._id);
  const attempts = await ExamAttempt.find({
    examId: { $in: examIds },
    studentId: userId,
  })
    .select('examId status')
    .lean();

  const attemptMap = {};
  for (const a of attempts) attemptMap[String(a.examId)] = a.status;

  const data = exams.map((e) => ({
    ...e,
    attemptStatus: attemptMap[String(e._id)] ?? null,
  }));

  return { data, pagination: paginationMeta(page, limit, total) };
}

async function getStudentExam(userId, instituteId, id) {
  const { batchId } = await getStudentBatchAndSubjects(userId, instituteId);
  if (!batchId) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  const exam = await Exam.findOne({
    _id: id,
    instituteId,
    batchId,
    isDeleted: false,
    status: 'published',
  })
    .populate(populateRefs)
    .lean();

  if (!exam) throw new AppError('Exam not found.', 404, 'NOT_FOUND');

  // Never send correct answers to students
  if (exam.questions) {
    exam.questions = exam.questions.map((q) => {
      const copy = { ...q };
      delete copy.correctOptionIndex;
      return copy;
    });
  }

  // Attach attempt status
  const attempt = await ExamAttempt.findOne({ examId: id, studentId: userId })
    .select('status')
    .lean();
  exam.attemptStatus = attempt?.status ?? null;

  return exam;
}

module.exports = {
  createTeacherExam,
  getManageExam,
  getStudentExam,
  getTeacherExam,
  listStudentExams,
  listTeacherExams,
  listTeacherManageExams,
  publishTeacherExam,
  removeTeacherExam,
  unpublishTeacherExam,
  updateTeacherExam,
};
