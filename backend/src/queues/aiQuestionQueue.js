const { Queue } = require('bullmq');
const IORedis = require('ioredis');
const config = require('../config/ai');
let queue;
let connection;
function getQueue() {
  if (!queue) {
    connection = new IORedis(config.redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    connection.on('error', () => {});
    queue = new Queue('ai-questions', { connection });
    queue.on('error', () => {}); // enqueue surfaces a bounded, sanitized error to the caller.
  }
  return queue;
}
async function enqueue(id) {
  const activeQueue = getQueue();
  let timer;
  try {
    await Promise.race([
      activeQueue.waitUntilReady(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('AI queue unavailable')),
          5000,
        );
      }),
    ]);
    return await activeQueue.add(
      'process',
      { id: String(id) },
      {
        jobId: String(id),
        attempts: 2,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  } finally {
    clearTimeout(timer);
  }
}
async function close() {
  if (queue) await queue.close();
  if (connection) await connection.quit();
}
module.exports = { enqueue, close };
