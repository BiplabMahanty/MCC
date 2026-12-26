const { z } = require('zod');

const { objectId, paginationFields } = require('./admin/common.validators');
const { EXAM_TYPES, EXAM_MODES } = require('../models/Exam');

const isoDatetime = z
  .string()
  .datetime({ message: 'Use ISO 8601 UTC datetime.' });

const examFields = {
  name: z.string().trim().min(2).max(200),
  examType: z.enum(EXAM_TYPES),
  academicSession: z.string().trim().min(1).max(30),
  batchId: objectId,
  subjectId: objectId.optional(),
  teacherIds: z.array(objectId).max(10).default([]),
  questionSetId: objectId.optional(),
  questionSetIds: z.array(objectId).min(1).max(100).optional(),
  questionIds: z.array(objectId).min(1).max(500).optional(),
  durationMinutes: z.number().int().min(1).max(600),
  startTime: isoDatetime,
  endTime: isoDatetime,
  totalMarks: z.number().min(1),
  marksPerQuestion: z.number().min(0.5),
  negativeMarking: z.boolean().default(false),
  negativeMarks: z.number().min(0).default(0),
  instructions: z.string().trim().max(3000).default(''),
  mode: z.enum(EXAM_MODES).default('online'),
  omrSubmissionDeadline: isoDatetime.nullable().optional(),
  omrAnswerKey: z.array(z.number().int().min(0).max(3)).max(50).default([]),
};

function validateOmrConfiguration(value, ctx) {
  if (value.mode !== 'offline') return;
  const answerKey = value.omrAnswerKey || [];
  if (answerKey.length !== 50) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['omrAnswerKey'],
      message: 'Offline Mahapatra OMR exams require exactly 50 answers (0=A, 1=B, 2=C, 3=D).',
    });
  }
  if (!value.omrSubmissionDeadline) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['omrSubmissionDeadline'],
      message: 'OMR submission deadline is required for offline exams.',
    });
  }
}

const examCreateSchema = z
  .object(examFields)
  .strict()
  .refine((d) => d.questionSetId || d.questionSetIds?.length || d.questionIds?.length, {
    message: 'Select at least one question set.',
    path: ['questionSetIds'],
  })
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), {
    message: 'endTime must be after startTime.',
    path: ['endTime'],
  })
  .superRefine(validateOmrConfiguration);

const examUpdateSchema = z
  .object(examFields)
  .partial()
  .strict()
  .refine((d) => !('questionSetId' in d) || d.questionSetId || d.questionSetIds?.length, {
    message: 'Select at least one question set.',
    path: ['questionSetIds'],
  })
  .refine(
    (d) =>
      !d.startTime || !d.endTime || new Date(d.endTime) > new Date(d.startTime),
    { message: 'endTime must be after startTime.', path: ['endTime'] },
  )
  .superRefine(validateOmrConfiguration);

const examListQuerySchema = z
  .object({
    ...paginationFields,
    limit: z.coerce.number().int().min(1).max(25).default(25),
    status: z.enum(['draft', 'published', 'cancelled']).optional(),
    batchId: objectId.optional(),
    subjectId: objectId.optional(),
  })
  .strict();

const examDuplicateSchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    batchId: objectId.optional(),
    startTime: isoDatetime,
    endTime: isoDatetime,
    durationMinutes: z.number().int().min(1).max(600).optional(),
    totalMarks: z.number().min(1).optional(),
    marksPerQuestion: z.number().min(0.5).optional(),
    negativeMarking: z.boolean().optional(),
    negativeMarks: z.number().min(0).optional(),
    instructions: z.string().trim().max(3000).optional(),
  })
  .strict()
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), {
    message: 'endTime must be after startTime.',
    path: ['endTime'],
  });

module.exports = { examCreateSchema, examListQuerySchema, examUpdateSchema, examDuplicateSchema };
