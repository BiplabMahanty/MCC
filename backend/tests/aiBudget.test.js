process.env.NODE_ENV = 'test';
jest.mock('../src/models/AiUsage', () => ({
  AiBudget: { updateOne: jest.fn(), findOneAndUpdate: jest.fn() },
  AiUsage: { create: jest.fn(), findOneAndUpdate: jest.fn() },
}));
jest.mock('../src/config/ai', () => ({
  model: 'gemini-3.1-flash-lite',
  inputRate: 0.25,
  outputRate: 1.5,
  outputTokens: 1000,
  monthlyBudget: 10,
  instituteBudget: 5,
}));
const { AiBudget, AiUsage } = require('../src/models/AiUsage');
const budget = require('../src/services/aiBudget.service');
const job = { _id: 'job', instituteId: 'institute' };
test('budget reservation uses an atomic combined spent/reserved bound', async () => {
  AiBudget.findOneAndUpdate.mockResolvedValue({});
  AiUsage.create.mockResolvedValue({ _id: 'usage' });
  await budget.reserve(job, 1000);
  expect(AiBudget.findOneAndUpdate).toHaveBeenCalledWith(
    expect.objectContaining({
      $expr: { $lte: [{ $add: ['$spent', '$reserved', 1750] }, 10000000] },
    }),
    { $inc: { reserved: 1750 } },
  );
});
test('releases global reservation when institute budget rejects the call', async () => {
  AiBudget.findOneAndUpdate
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce(null);
  await expect(budget.reserve(job, 1000)).rejects.toMatchObject({
    code: 'AI_BUDGET_EXCEEDED',
  });
  expect(AiBudget.updateOne).toHaveBeenCalledWith(
    { _id: expect.stringMatching(/^global:/) },
    { $inc: { reserved: -1750 } },
  );
  expect(AiUsage.create).not.toHaveBeenCalled();
});
test('settlement includes thinking tokens and cannot run twice', async () => {
  const usage = {
    _id: 'usage',
    instituteId: 'institute',
    month: '2026-12',
    reservation: 1750,
  };
  AiUsage.findOneAndUpdate
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce(null);
  const tokens = {
    promptTokenCount: 100,
    candidatesTokenCount: 100,
    thoughtsTokenCount: 200,
  };
  await budget.settle(usage, tokens);
  await budget.settle(usage, tokens);
  expect(AiBudget.updateOne).toHaveBeenCalledTimes(2);
  expect(AiBudget.updateOne).toHaveBeenCalledWith(
    { _id: 'global:2026-12' },
    { $inc: { reserved: -1750, spent: 475 } },
  );
});
