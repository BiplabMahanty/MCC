const PERMISSIONS = Object.freeze({
  QUESTION_VIEW: 'question.view',
  QUESTION_CREATE: 'question.create',
  QUESTION_UPDATE: 'question.update',
  QUESTION_DELETE: 'question.delete',
  QUESTION_BULK_CREATE: 'question.bulk_create',
  QUESTION_SET_VIEW: 'question_set.view',
  QUESTION_SET_CREATE: 'question_set.create',
  QUESTION_SET_UPDATE: 'question_set.update',
  QUESTION_SET_DELETE: 'question_set.delete',
  EXAM_VIEW: 'exam.view',
  EXAM_CREATE: 'exam.create',
  EXAM_UPDATE: 'exam.update',
  EXAM_DELETE: 'exam.delete',
  EXAM_PUBLISH: 'exam.publish',
  EXAM_UNPUBLISH: 'exam.unpublish',
  RESULT_VIEW: 'result.view',
  RESULT_PUBLISH: 'result.publish',
  RESULT_UNPUBLISH: 'result.unpublish',
});

const PERMISSION_VALUES = Object.freeze(Object.values(PERMISSIONS));

module.exports = { PERMISSIONS, PERMISSION_VALUES };
