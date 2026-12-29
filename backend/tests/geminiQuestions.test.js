process.env.NODE_ENV = 'test';
jest.mock('../src/config/ai', () => ({
  key: 'test-key',
  model: 'gemini-3.1-flash-lite',
  inputTokens: 60000,
  outputTokens: 12000,
  timeoutMs: 1000,
}));
jest.mock('../src/services/aiBudget.service', () => ({
  reserve: jest.fn().mockResolvedValue({ _id: 'reservation' }),
  settle: jest.fn().mockResolvedValue(),
}));
const provider = require('../src/services/geminiQuestions.service');
const budget = require('../src/services/aiBudget.service');
const originalFetch = global.fetch;
afterAll(() => {
  global.fetch = originalFetch;
});
beforeEach(() => {
  global.fetch = jest.fn();
});
const job = {
  mode: 'generate',
  generated: 0,
  settings: {
    count: 1,
    subjectName: 'Maths',
    chapterName: 'Numbers',
    topic: 'Addition',
    difficulty: 'easy',
    language: 'English',
    guidance: '',
  },
};
function response(body, status = 200) {
  return { ok: status === 200, status, json: async () => body };
}
function content() {
  return {
    questions: [
      {
        originalNumber: '1',
        content: [{ type: 'text', value: '2 + 2?' }],
        options: [3, 4].map((n) => ({
          content: [{ type: 'text', value: String(n) }],
        })),
        correctOptionIndex: 1,
        warnings: [],
      },
    ],
    hasMore: false,
    warnings: [],
  };
}
test('passes structured JSON configuration, no search tools, and records actual usage', async () => {
  global.fetch
    .mockResolvedValueOnce(response({ totalTokens: 20 }))
    .mockResolvedValueOnce(
      response({
        candidates: [
          {
            finishReason: 'STOP',
            content: { parts: [{ text: JSON.stringify(content()) }] },
          },
        ],
        usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 60 },
      }),
    );
  const result = await provider.generate(job, [], []);
  expect(result.questions).toHaveLength(1);
  const body = JSON.parse(global.fetch.mock.calls[1][1].body);
  expect(body.generationConfig.maxOutputTokens).toBe(12000);
  expect(body.generationConfig.responseJsonSchema).toBeDefined();
  expect(body.tools).toBeUndefined();
  expect(budget.settle).toHaveBeenCalledWith(expect.anything(), {
    promptTokenCount: 20,
    candidatesTokenCount: 60,
  });
});
test('rejects truncated output and still accounts for tokens already spent', async () => {
  global.fetch
    .mockResolvedValueOnce(response({ totalTokens: 20 }))
    .mockResolvedValueOnce(
      response({
        candidates: [{ finishReason: 'MAX_TOKENS' }],
        usageMetadata: { promptTokenCount: 20, candidatesTokenCount: 12000 },
      }),
    );
  await expect(provider.generate(job, [], [])).rejects.toMatchObject({
    code: 'AI_INCOMPLETE',
  });
  expect(budget.settle).toHaveBeenCalled();
});
test('provider authentication errors return a safe message without provider secrets', async () => {
  global.fetch
    .mockResolvedValueOnce(response({ totalTokens: 20 }))
    .mockResolvedValueOnce(
      response({ error: { message: 'test-key secret' } }, 403),
    );
  await expect(provider.generate(job, [], [])).rejects.toMatchObject({
    code: 'AI_PROVIDER_ERROR',
    message: expect.not.stringContaining('test-key'),
  });
  expect(budget.settle).toHaveBeenCalledWith(expect.anything(), null, true);
});
test('budget rejection prevents the generation request', async () => {
  global.fetch.mockResolvedValueOnce(response({ totalTokens: 20 }));
  budget.reserve.mockRejectedValueOnce(new Error('budget exhausted'));
  await expect(provider.generate(job, [], [])).rejects.toThrow(
    'budget exhausted',
  );
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
