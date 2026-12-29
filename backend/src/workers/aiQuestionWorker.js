const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const config = require('../config/ai');
const Job = require('../models/AiQuestionJob');
const Draft = require('../models/AiQuestionDraft');
const queue = require('../queues/aiQuestionQueue');
const { processJob } = require('../services/aiQuestions.service');
const logger = require('../config/logger');

async function startAiQuestionWorker() {
  // Create idempotency indexes before the worker accepts any paid jobs.
  await Promise.all([Job.init(), Draft.init()]);
  const connection = new IORedis(config.redisUrl, {
    maxRetriesPerRequest: null,
  });
  connection.on('error', () => {});
  const worker = new Worker(
    'ai-questions',
    (task) =>
      processJob(task.data.id, task.attemptsMade + 1 < task.opts.attempts),
    { connection, concurrency: 1 },
  );
  worker.on('error', () =>
    logger.error('AI worker connection error; check Redis.'),
  );
  worker.on('failed', (task) =>
    logger.warn(
      { jobId: task?.data.id },
      'AI job attempt failed; drafts retained.',
    ),
  );
  // BullMQ recovers stalled work; also recover jobs created just before a queue outage.
  const pending = await Job.find({
    status: { $in: ['queued', 'processing'] },
  }).select('_id');
  for (const job of pending) {
    try {
      await queue.enqueue(job._id);
    } catch {
      await Job.updateOne(
        { _id: job._id, status: 'queued' },
        {
          $set: {
            status: 'failed',
            error: 'Background queue is unavailable. Check Redis and retry.',
          },
        },
      );
    }
  }
  return async () => {
    await worker.close();
    await connection.quit();
    await queue.close();
  };
}
module.exports = { startAiQuestionWorker };
