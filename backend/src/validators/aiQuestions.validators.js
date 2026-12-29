const { z } = require('zod');
const { objectId } = require('./admin/common.validators');
const { questionCreateSchema } = require('./questions.validators');

const source = z
  .object({
    storageKey: z.string().min(1).max(500),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    role: z.enum(['page', 'answerKey']).default('page'),
  })
  .strict();
const createJobSchema = z
  .object({
    requestId: z.string().uuid(),
    mode: z.enum(['scan', 'generate']),
    subjectId: objectId,
    chapterId: objectId,
    topic: z.string().trim().min(1).max(120),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    language: z.string().trim().min(1).max(60).default('English'),
    guidance: z.string().trim().max(2000).default(''),
    count: z.number().int().min(1).max(50).default(10),
    sources: z.array(source).max(10).default([]),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.mode === 'scan' && !value.sources.some((s) => s.role === 'page'))
      ctx.addIssue({
        code: 'custom',
        message: 'Upload at least one question page.',
        path: ['sources'],
      });
    if (value.sources.filter((s) => s.role === 'answerKey').length > 2)
      ctx.addIssue({
        code: 'custom',
        message: 'At most two answer-key images.',
        path: ['sources'],
      });
    if (value.mode === 'generate' && value.sources.length)
      ctx.addIssue({
        code: 'custom',
        message: 'Generation does not accept source images.',
        path: ['sources'],
      });
  });

// Drafts can be incomplete; the strict question schema is enforced at commit.
const draftQuestion = z
  .object({
    subjectId: objectId,
    chapterId: objectId,
    topic: z.string().max(120),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    content: z.array(z.record(z.string(), z.unknown())).max(30),
    options: z
      .array(
        z
          .object({
            content: z.array(z.record(z.string(), z.unknown())).max(5),
          })
          .strict(),
      )
      .max(8),
    correctOptionIndex: z.number().int().min(0).max(7).nullable(),
    isActive: z.boolean(),
  })
  .strict();
const editDraftSchema = z
  .object({
    revision: z.number().int().min(0),
    question: draftQuestion,
    reviewed: z.boolean(),
    discarded: z.boolean().default(false),
  })
  .strict();
const commitSchema = z
  .object({ draftIds: z.array(objectId).min(1).max(100) })
  .strict();
function validationErrors(question) {
  const result = questionCreateSchema.safeParse(question);
  return result.success
    ? []
    : result.error.issues.map(
        (issue) => `${issue.path.join('.')}: ${issue.message}`,
      );
}
module.exports = {
  createJobSchema,
  editDraftSchema,
  commitSchema,
  validationErrors,
};
