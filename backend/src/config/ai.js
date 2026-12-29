const env = require('./env');

function number(name, fallback, min = 1, max = Infinity) {
  const value = Number(process.env[name] || fallback);
  if (!Number.isFinite(value) || value < min || value > max)
    throw new Error(`Invalid ${name}`);
  return value;
}

module.exports = {
  key: process.env.GEMINI_API_KEY || '',
  model: (process.env.AI_MODEL || 'gemini-3.1-flash-lite').replace(
    /^models\//,
    '',
  ),
  outputTokens: Math.floor(number('AI_MAX_OUTPUT_TOKENS', 12000, 1024, 65536)),
  inputTokens: 60000,
  maxCalls: Math.floor(number('AI_MAX_CALLS_PER_JOB', 60, 1, 200)),
  monthlyBudget: number('AI_MONTHLY_BUDGET_USD', 10, 0),
  instituteBudget: number('AI_INSTITUTE_MONTHLY_BUDGET_USD', 10, 0),
  inputRate: number('AI_INPUT_USD_PER_MILLION', 0.25, 0),
  outputRate: number('AI_OUTPUT_USD_PER_MILLION', 1.5, 0),
  timeoutMs: 120000,
  redisUrl: env.redisUrl,
};
