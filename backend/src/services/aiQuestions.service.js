const Job = require('../models/AiQuestionJob');
const Draft = require('../models/AiQuestionDraft');
const Subject = require('../models/Subject');
const Chapter = require('../models/Chapter');
const Question = require('../models/Question');
const AppError = require('../utils/AppError');
const images = require('./aiQuestionImages.service');
const provider = require('./geminiQuestions.service');
const queue = require('../queues/aiQuestionQueue');
const config = require('../config/ai');
const { questionCreateSchema } = require('../validators/questions.validators');
const { validationErrors } = require('../validators/aiQuestions.validators');
const { createFromAiDraft } = require('./questions.service');

function textOf(question) {
  return (question.content || [])
    .map((b) =>
      b.type === 'table'
        ? [...(b.headers || []), ...(b.rows || []).flat()].join(' ')
        : b.value || b.alt || '',
    )
    .join(' ');
}
function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}
function similar(a, b) {
  const left = normalize(a),
    right = normalize(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const x = new Set(left.split(' ')),
    y = new Set(right.split(' '));
  if (x.size < 5 || y.size < 5) return false;
  return (
    [...x].filter((word) => y.has(word)).length / new Set([...x, ...y]).size >=
    0.85
  );
}

async function ownership(instituteId, subjectId, chapterId) {
  const subject = await Subject.findOne({
    _id: subjectId,
    instituteId,
    isActive: true,
    isDeleted: false,
  }).lean();
  const chapter = await Chapter.findOne({
    _id: chapterId,
    subjectId,
    instituteId,
    isActive: true,
    isDeleted: false,
  }).lean();
  if (!subject || !chapter)
    throw new AppError(
      'Select an active subject and a chapter belonging to that subject and institute.',
      400,
      'INVALID_AI_ASSIGNMENT',
    );
  return { subjectName: subject.name, chapterName: chapter.name };
}
async function getJob(instituteId, id) {
  const job = await Job.findOne({ _id: id, instituteId });
  if (!job) throw new AppError('AI job not found.', 404, 'NOT_FOUND');
  return job;
}

async function create(instituteId, userId, input) {
  const existing = await Job.findOne({
    instituteId,
    requestId: input.requestId,
  });
  if (existing) return existing;
  if (!config.key)
    throw new AppError(
      'Configure GEMINI_API_KEY in backend/.env first.',
      503,
      'AI_NOT_CONFIGURED',
    );
  const names = await ownership(instituteId, input.subjectId, input.chapterId);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (
    (await Job.countDocuments({ instituteId, createdAt: { $gte: since } })) >=
    50
  )
    throw new AppError(
      'Daily limit of 50 AI jobs reached.',
      429,
      'AI_DAILY_LIMIT',
    );
  const sources = [];
  for (const source of input.sources)
    sources.push(await images.resolve(instituteId, source));
  const { requestId, mode, sources: ignored, ...settings } = input;
  void ignored;
  let job;
  try {
    job = await Job.create({
      instituteId,
      createdBy: userId,
      requestId,
      mode,
      sources,
      settings: { ...settings, ...names },
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    return Job.findOne({ instituteId, requestId });
  }
  try {
    await queue.enqueue(job._id);
  } catch {
    job.status = 'failed';
    job.error = 'Background queue is unavailable. Check Redis and retry.';
    await job.save();
  }
  return job;
}

async function detail(instituteId, id) {
  const job = await getJob(instituteId, id);
  const drafts = await Draft.find({ jobId: id, instituteId })
    .sort({ sourceIndex: 1, createdAt: 1, _id: 1 })
    .lean();
  return {
    ...job.toObject(),
    drafts: drafts.map((d) => ({ ...d, errors: validationErrors(d.question) })),
  };
}

async function edit(instituteId, jobId, draftId, input) {
  const job = await getJob(instituteId, jobId);
  if (['queued', 'processing'].includes(job.status))
    throw new AppError(
      'Wait for processing to finish before editing.',
      409,
      'AI_BUSY',
    );
  await ownership(
    instituteId,
    input.question.subjectId,
    input.question.chapterId,
  );
  if (await Question.exists({ _id: draftId, instituteId }))
    throw new AppError(
      'This draft is already saved. Edit it from the question bank.',
      409,
      'AI_ALREADY_SAVED',
    );
  const result = await Draft.findOneAndUpdate(
    {
      _id: draftId,
      jobId,
      instituteId,
      revision: input.revision,
      savedQuestionId: null,
      $or: [
        { committingUntil: null },
        { committingUntil: { $lt: new Date() } },
      ],
    },
    {
      $set: {
        question: input.question,
        reviewed: input.reviewed,
        discarded: input.discarded,
      },
      $inc: { revision: 1 },
    },
    { new: true },
  );
  if (!result)
    throw new AppError(
      'Draft changed or is being saved. Reload it before editing.',
      409,
      'AI_DRAFT_CONFLICT',
    );
  return { ...result.toObject(), errors: validationErrors(result.question) };
}

async function commit(instituteId, userId, jobId, draftIds) {
  const job = await getJob(instituteId, jobId);
  if (['queued', 'processing'].includes(job.status))
    throw new AppError('Wait for processing to finish.', 409, 'AI_BUSY');
  const ids = [...new Set(draftIds)];
  const drafts = await Draft.find({ _id: { $in: ids }, jobId, instituteId });
  if (drafts.length !== ids.length)
    throw new AppError(
      'Some drafts do not belong to this job.',
      400,
      'INVALID_DRAFTS',
    );
  const results = [];
  for (const draft of drafts) {
    const saved = await Question.findOne({ _id: draft._id, instituteId })
      .select('_id')
      .lean();
    if (saved) {
      await Draft.updateOne(
        { _id: draft._id, instituteId },
        {
          $set: { savedQuestionId: saved._id },
          $unset: { committingUntil: 1 },
        },
      );
      results.push({ draftId: draft._id, questionId: saved._id });
      continue;
    }
    if (draft.discarded) {
      results.push({
        draftId: draft._id,
        error: 'Restore this skipped question before saving.',
      });
      continue;
    }
    if (!draft.reviewed) {
      results.push({
        draftId: draft._id,
        error: 'Review and approve this question first.',
      });
      continue;
    }
    const parsed = questionCreateSchema.safeParse(draft.question);
    if (!parsed.success) {
      results.push({
        draftId: draft._id,
        error: validationErrors(draft.question).join('; '),
      });
      continue;
    }
    const locked = await Draft.findOneAndUpdate(
      {
        _id: draft._id,
        instituteId,
        revision: draft.revision,
        savedQuestionId: null,
        $or: [
          { committingUntil: null },
          { committingUntil: { $lt: new Date() } },
        ],
      },
      { $set: { committingUntil: new Date(Date.now() + 600000) } },
    );
    if (!locked) {
      results.push({
        draftId: draft._id,
        error: 'Draft changed or another save is in progress.',
      });
      continue;
    }
    try {
      await ownership(
        instituteId,
        parsed.data.subjectId,
        parsed.data.chapterId,
      );
      const question = await createFromAiDraft(
        instituteId,
        userId,
        draft._id,
        parsed.data,
      );
      await Draft.updateOne(
        { _id: draft._id, instituteId },
        {
          $set: { savedQuestionId: question._id },
          $unset: { committingUntil: 1 },
        },
      );
      results.push({ draftId: draft._id, questionId: question._id });
    } catch (error) {
      await Draft.updateOne(
        { _id: draft._id, instituteId },
        { $unset: { committingUntil: 1 } },
      );
      results.push({
        draftId: draft._id,
        error: error.isOperational
          ? error.message
          : 'Save failed; retry this draft.',
      });
    }
  }
  return results;
}

async function retry(instituteId, id) {
  const job = await getJob(instituteId, id);
  if (job.status !== 'failed' || !job.retryable)
    throw new AppError(
      'This job cannot be retried. Start a new job with clearer or smaller sections.',
      409,
      'AI_RETRY_UNAVAILABLE',
    );
  const claimed = await Job.findOneAndUpdate(
    { _id: id, instituteId, status: 'failed' },
    { $set: { status: 'queued', error: '' } },
    { new: true },
  );
  if (!claimed)
    throw new AppError('A retry is already in progress.', 409, 'AI_BUSY');
  try {
    await queue.enqueue(id);
  } catch {
    await Job.updateOne(
      { _id: id },
      { $set: { status: 'failed', error: 'Redis queue is unavailable.' } },
    );
  }
  return getJob(instituteId, id);
}

async function processJob(id, retryOnTransient = false) {
  const job = await Job.findById(id);
  if (!job || job.status === 'review') return;
  job.status = 'processing';
  job.error = '';
  await job.save();
  try {
    await ownership(
      job.instituteId,
      job.settings.subjectId,
      job.settings.chapterId,
    );
    const pages = job.sources.filter((s) => s.role === 'page');
    const keys = job.sources.filter((s) => s.role === 'answerKey');
    const recent = await Question.find({
      instituteId: job.instituteId,
      subjectId: job.settings.subjectId,
      chapterId: job.settings.chapterId,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .select('content')
      .lean();
    const priorDrafts = await Draft.find({
      jobId: id,
      instituteId: job.instituteId,
    }).lean();
    const prior = [
      ...recent.map(textOf),
      ...priorDrafts.map((d) => textOf(d.question)),
    ];
    const imageCache = new Map();
    const loadImage = async (source) => {
      if (!imageCache.has(source.storageKey))
        imageCache.set(
          source.storageKey,
          await images.resolve(job.instituteId, source, true),
        );
      return imageCache.get(source.storageKey);
    };
    while (
      job.mode === 'generate'
        ? job.generated < job.settings.count
        : job.cursor.source < pages.length
    ) {
      if (job.calls >= config.maxCalls) {
        job.retryable = false;
        throw new AppError(
          'Processing allowance reached. Existing drafts are safe; start another job for the remaining page sections.',
          400,
          'AI_JOB_LIMIT',
        );
      }
      const sourceIndex = job.mode === 'scan' ? job.cursor.source : 0;
      const offset = job.mode === 'scan' ? job.cursor.offset : job.generated;
      const inputs =
        job.mode === 'scan'
          ? await Promise.all([pages[sourceIndex], ...keys].map(loadImage))
          : [];
      job.calls += 1;
      await job.save();
      const output = await provider.generate(job, inputs, prior.slice(-100));
      if (job.mode === 'scan' && offset > 0 && output.questions.length) {
        const earlier = await Draft.find({
          jobId: id,
          instituteId: job.instituteId,
          sourceIndex,
        }).lean();
        const repeated = output.questions.every((item) =>
          earlier.some(
            (d) =>
              Number(d.sourceKey.split(':')[1]) < offset &&
              d.originalNumber === item.originalNumber &&
              normalize(textOf(d.question)) === normalize(textOf(item)),
          ),
        );
        if (repeated)
          throw new AppError(
            'AI repeated an earlier section. Completed drafts are safe. Crop the remaining section and start a new scan.',
            502,
            'AI_SCAN_NO_PROGRESS',
          );
      }
      for (const [index, item] of output.questions.entries()) {
        const question = {
          subjectId: String(job.settings.subjectId),
          chapterId: String(job.settings.chapterId),
          topic: job.settings.topic,
          difficulty: job.settings.difficulty,
          content: item.content,
          options: item.options,
          correctOptionIndex: item.correctOptionIndex,
          isActive: false,
        };
        const warnings = [...item.warnings];
        const text = textOf(question);
        if (prior.some((previous) => similar(previous, text)))
          warnings.push(
            'Possible duplicate or similar question. Compare with existing questions before approving.',
          );
        const words = normalize(text)
          .split(' ')
          .filter((w) => w.length > 2)
          .slice(0, 12)
          .join(' ');
        if (words) {
          const matches = await Question.find({
            instituteId: job.instituteId,
            subjectId: question.subjectId,
            isDeleted: false,
            $text: { $search: words },
          })
            .select('content')
            .limit(10)
            .lean();
          if (
            matches.some((q) => similar(textOf(q), text)) &&
            !warnings.some((w) => w.includes('duplicate'))
          )
            warnings.push('Possible duplicate in the question bank.');
        }
        await Draft.updateOne(
          { jobId: id, sourceKey: `${sourceIndex}:${offset + index}` },
          {
            $setOnInsert: {
              instituteId: job.instituteId,
              jobId: id,
              sourceKey: `${sourceIndex}:${offset + index}`,
              sourceIndex,
              originalNumber: item.originalNumber,
              question,
              warnings,
            },
          },
          { upsert: true },
        );
        prior.push(text);
      }
      job.warnings = [...new Set([...job.warnings, ...output.warnings])].slice(
        -100,
      );
      job.batches += 1;
      if (job.mode === 'generate') job.generated += output.questions.length;
      else if (output.hasMore) job.cursor.offset += output.questions.length;
      else {
        job.cursor.source += 1;
        job.cursor.offset = 0;
      }
      await job.save();
    }
    if (job.mode === 'scan') {
      job.warnings = [
        ...new Set([
          ...job.warnings,
          'Compare the extracted count and source numbering with every original page. AI cannot guarantee that every visible question was detected.',
        ]),
      ];
    }
    job.status = 'review';
    await job.save();
  } catch (error) {
    const smallerBatch =
      ['AI_INCOMPLETE', 'AI_INVALID_OUTPUT'].includes(error.code) &&
      (job.batchSize || 10) > 1;
    if (smallerBatch)
      job.batchSize = Math.max(1, Math.floor((job.batchSize || 10) / 2));
    const transient =
      error.code === 'AI_CONNECTION' ||
      error.providerStatus >= 500 ||
      smallerBatch;
    if (['AI_SCAN_NO_PROGRESS', 'AI_INPUT_TOO_LARGE'].includes(error.code))
      job.retryable = false;
    job.status = transient && retryOnTransient ? 'queued' : 'failed';
    job.error = error.isOperational
      ? error.message
      : 'AI processing failed. Completed drafts are preserved; retry the remaining work.';
    await job.save();
    if (transient) throw error;
  }
}

module.exports = {
  create,
  detail,
  edit,
  commit,
  retry,
  processJob,
  ownership,
  similar,
  textOf,
};
