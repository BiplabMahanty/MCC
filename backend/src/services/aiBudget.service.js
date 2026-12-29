const { AiBudget, AiUsage } = require('../models/AiUsage');
const config = require('../config/ai');
const AppError = require('../utils/AppError');

function cost(input, output) {
  return Math.ceil(input * config.inputRate + output * config.outputRate); // micro-USD
}
function ids(instituteId, month) {
  return [`global:${month}`, `${instituteId}:${month}`];
}

async function reserve(job, inputTokens) {
  const month = new Date().toISOString().slice(0, 7);
  const amount = cost(inputTokens, config.outputTokens);
  const keys = ids(job.instituteId, month);
  const acquired = [];
  try {
    for (const [index, key] of keys.entries()) {
      try {
        await AiBudget.updateOne(
          { _id: key },
          { $setOnInsert: { spent: 0, reserved: 0 } },
          { upsert: true },
        );
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
      const budget =
        (index === 0 ? config.monthlyBudget : config.instituteBudget) * 1e6;
      const result = await AiBudget.findOneAndUpdate(
        {
          _id: key,
          $expr: { $lte: [{ $add: ['$spent', '$reserved', amount] }, budget] },
        },
        { $inc: { reserved: amount } },
      );
      if (!result)
        throw new AppError(
          'Monthly AI budget reached. Review usage or increase the configured budget.',
          429,
          'AI_BUDGET_EXCEEDED',
        );
      acquired.push(key);
    }
    return await AiUsage.create({
      instituteId: job.instituteId,
      jobId: job._id,
      month,
      model: config.model,
      reservation: amount,
      state: 'reserved',
    });
  } catch (error) {
    await Promise.all(
      acquired.map((key) =>
        AiBudget.updateOne({ _id: key }, { $inc: { reserved: -amount } }),
      ),
    );
    throw error;
  }
}

async function settle(usage, metadata, rejected = false) {
  const inputTokens = metadata?.promptTokenCount || 0;
  const outputTokens =
    (metadata?.candidatesTokenCount || 0) + (metadata?.thoughtsTokenCount || 0);
  // Unknown outcomes retain the full estimate rather than releasing possibly billed spend.
  const amount = rejected
    ? 0
    : metadata
      ? cost(inputTokens, outputTokens)
      : usage.reservation;
  const claimed = await AiUsage.findOneAndUpdate(
    { _id: usage._id, state: 'reserved' },
    {
      $set: {
        inputTokens,
        outputTokens,
        cost: amount,
        state: rejected ? 'rejected' : metadata ? 'completed' : 'uncertain',
      },
    },
  );
  if (!claimed) return;
  await Promise.all(
    ids(usage.instituteId, usage.month).map((key) =>
      AiBudget.updateOne(
        { _id: key },
        { $inc: { reserved: -usage.reservation, spent: amount } },
      ),
    ),
  );
}

async function summary(instituteId) {
  const month = new Date().toISOString().slice(0, 7);
  const record = await AiBudget.findById(`${instituteId}:${month}`).lean();
  return {
    month,
    spentUsd: (record?.spent || 0) / 1e6,
    reservedUsd: (record?.reserved || 0) / 1e6,
    budgetUsd: config.instituteBudget,
    model: config.model,
    configured: Boolean(config.key),
  };
}
module.exports = { reserve, settle, summary, cost };
