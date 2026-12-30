process.env.NODE_ENV = 'test';

jest.mock('../src/models/AiQuestionJob', () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  countDocuments: jest.fn(),
}));
jest.mock('../src/models/AiQuestionDraft', () => ({
  find: jest.fn(),
  updateOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));
jest.mock('../src/models/Question', () => ({
  find: jest.fn(),
  findOne: jest.fn(),
  exists: jest.fn(),
}));
jest.mock('../src/models/Subject', () => ({ findOne: jest.fn() }));
jest.mock('../src/models/Chapter', () => ({ findOne: jest.fn() }));
jest.mock('../src/services/questions.service', () => ({
  createFromAiDraft: jest.fn(),
}));
jest.mock('../src/services/geminiQuestions.service', () => ({
  generate: jest.fn(),
}));
jest.mock('../src/services/aiQuestionImages.service', () => ({
  resolve: jest.fn(),
}));
jest.mock('../src/queues/aiQuestionQueue', () => ({ enqueue: jest.fn() }));

const service = require('../src/services/aiQuestions.service');
const Job = require('../src/models/AiQuestionJob');
const Draft = require('../src/models/AiQuestionDraft');
const Question = require('../src/models/Question');
const Subject = require('../src/models/Subject');
const Chapter = require('../src/models/Chapter');
const provider = require('../src/services/geminiQuestions.service');
const images = require('../src/services/aiQuestionImages.service');
const questions = require('../src/services/questions.service');
const {
  createJobSchema,
  validationErrors,
} = require('../src/validators/aiQuestions.validators');

const instituteId = '66f000000000000000000010';
const subjectId = '66f000000000000000000020';
const chapterId = '66f000000000000000000030';
const jobId = '66f000000000000000000040';
const draftId = '66f000000000000000000050';
function question() {
  return {
    subjectId,
    chapterId,
    topic: 'Maths',
    difficulty: 'easy',
    content: [{ type: 'text', value: 'What is 2 + 2?' }],
    options: [3, 4].map((n) => ({
      content: [{ type: 'text', value: String(n) }],
    })),
    correctOptionIndex: 1,
    isActive: false,
  };
}
function query(value) {
  const result = {
    lean: jest.fn().mockResolvedValue(value),
    sort: jest.fn(),
    select: jest.fn(),
    limit: jest.fn(),
  };
  result.sort.mockReturnValue(result);
  result.select.mockReturnValue(result);
  result.limit.mockReturnValue(result);
  return result;
}
function ownership() {
  Subject.findOne.mockReturnValue(query({ name: 'Maths' }));
  Chapter.findOne.mockReturnValue(query({ name: 'Numbers' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  ownership();
});

test('requires source pages for scanning; accepts generation of 50 but rejects 51', () => {
  const base = {
    requestId: '04f2a5c9-2fb7-44d0-9ba2-5a560ecbe315',
    subjectId,
    chapterId,
    topic: 'Maths',
    difficulty: 'easy',
  };
  expect(createJobSchema.safeParse({ ...base, mode: 'scan' }).success).toBe(
    false,
  );
  expect(
    createJobSchema.safeParse({ ...base, mode: 'generate', count: 50 }).success,
  ).toBe(true);
  expect(
    createJobSchema.safeParse({ ...base, mode: 'generate', count: 51 }).success,
  ).toBe(false);
});
test('blocks saving missing or invalid answers and malformed formulas', () => {
  expect(validationErrors(question())).toEqual([]);
  expect(
    validationErrors({ ...question(), correctOptionIndex: null }).length,
  ).toBeGreaterThan(0);
  expect(
    validationErrors({ ...question(), correctOptionIndex: 7 }).length,
  ).toBeGreaterThan(0);
  expect(
    validationErrors({
      ...question(),
      content: [{ type: 'formula', value: '\\invalidcommand{' }],
    }).length,
  ).toBeGreaterThan(0);
});
test('job access is scoped to institute, and missing/foreign jobs are rejected', async () => {
  Job.findOne.mockResolvedValue(null);
  await expect(service.detail(instituteId, jobId)).rejects.toMatchObject({
    statusCode: 404,
  });
  expect(Job.findOne).toHaveBeenCalledWith({ _id: jobId, instituteId });
});
test('chapter must belong to the selected subject and institute', async () => {
  Chapter.findOne.mockReturnValue(query(null));
  await expect(
    service.ownership(instituteId, subjectId, chapterId),
  ).rejects.toMatchObject({ code: 'INVALID_AI_ASSIGNMENT' });
  expect(Chapter.findOne).toHaveBeenCalledWith(
    expect.objectContaining({ subjectId, instituteId }),
  );
});
test('valid unreviewed drafts commit as active questions', async () => {
  Job.findOne.mockResolvedValue({ status: 'review' });
  Draft.find.mockResolvedValue([
    { _id: draftId, reviewed: false, question: question() },
  ]);
  Question.findOne.mockReturnValue(query(null));
  Draft.findOneAndUpdate.mockResolvedValue({ _id: draftId });
  questions.createFromAiDraft.mockResolvedValue({ _id: draftId });
  const result = await service.commit(instituteId, instituteId, jobId, [
    draftId,
  ]);
  expect(result).toEqual([{ draftId, questionId: draftId }]);
  expect(questions.createFromAiDraft).toHaveBeenCalledWith(
    instituteId,
    instituteId,
    draftId,
    expect.objectContaining({ isActive: true }),
  );
});
test('unreviewed drafts with missing answers still cannot be committed', async () => {
  Job.findOne.mockResolvedValue({ status: 'review' });
  Draft.find.mockResolvedValue([
    {
      _id: draftId,
      reviewed: false,
      question: { ...question(), correctOptionIndex: null },
    },
  ]);
  Question.findOne.mockReturnValue(query(null));
  const result = await service.commit(instituteId, instituteId, jobId, [
    draftId,
  ]);
  expect(result[0].error).toBeTruthy();
  expect(Draft.findOneAndUpdate).not.toHaveBeenCalled();
  expect(questions.createFromAiDraft).not.toHaveBeenCalled();
});
test('skipped drafts cannot be committed even if previously reviewed', async () => {
  Job.findOne.mockResolvedValue({ status: 'review' });
  Draft.find.mockResolvedValue([
    { _id: draftId, reviewed: true, discarded: true, question: question() },
  ]);
  Question.findOne.mockReturnValue(query(null));
  const result = await service.commit(instituteId, instituteId, jobId, [
    draftId,
  ]);
  expect(result[0].error).toMatch(/Restore/);
  expect(questions.createFromAiDraft).not.toHaveBeenCalled();
});

test('repeat commit returns the existing question without creating it again', async () => {
  Job.findOne.mockResolvedValue({ status: 'review' });
  Draft.find.mockResolvedValue([
    { _id: draftId, reviewed: true, question: question() },
  ]);
  Question.findOne.mockReturnValue(query({ _id: draftId }));
  const result = await service.commit(instituteId, instituteId, jobId, [
    draftId,
    draftId,
  ]);
  expect(result).toEqual([{ draftId, questionId: draftId }]);
  expect(questions.createFromAiDraft).not.toHaveBeenCalled();
});
test('commit rejects draft identifiers belonging to another job', async () => {
  Job.findOne.mockResolvedValue({ status: 'review' });
  Draft.find.mockResolvedValue([]);
  await expect(
    service.commit(instituteId, instituteId, jobId, [draftId]),
  ).rejects.toMatchObject({ code: 'INVALID_DRAFTS' });
});
test('duplicate matching preserves Bengali text and ignores punctuation', () => {
  expect(service.similar('বাংলার রাজধানী কী?', 'বাংলার রাজধানী কী')).toBe(true);
  expect(service.similar('What is 2 + 2?', 'Who discovered oxygen?')).toBe(
    false,
  );
});
test('scan continues beyond 80 questions and checkpoints each batch', async () => {
  const job = {
    _id: jobId,
    instituteId,
    mode: 'scan',
    settings: { subjectId, chapterId, topic: 'Maths', difficulty: 'easy' },
    sources: [{ role: 'page', storageKey: 'page' }],
    cursor: { source: 0, offset: 0 },
    calls: 0,
    batches: 0,
    warnings: [],
    save: jest.fn().mockResolvedValue(),
  };
  Job.findById.mockResolvedValue(job);
  Question.find.mockImplementation(() => query([]));
  Draft.find.mockReturnValue(query([]));
  images.resolve.mockResolvedValue({ mimeType: 'image/jpeg', data: 'test' });
  let call = 0;
  provider.generate.mockImplementation(async () => {
    call += 1;
    return {
      questions: Array.from({ length: call === 9 ? 5 : 10 }, (_, index) => ({
        ...question(),
        originalNumber: String((call - 1) * 10 + index + 1),
        warnings: [],
      })),
      warnings: [],
      hasMore: call < 9,
    };
  });
  await service.processJob(jobId);
  expect(Draft.updateOne).toHaveBeenCalledTimes(85);
  expect(job.status).toBe('review');
  expect(job.cursor.source).toBe(1);
  expect(job.calls).toBe(9);
});
test('failed generation preserves completed batches and can resume from its checkpoint', async () => {
  const job = {
    _id: jobId,
    instituteId,
    mode: 'generate',
    settings: {
      subjectId,
      chapterId,
      topic: 'Maths',
      difficulty: 'easy',
      count: 20,
    },
    sources: [],
    cursor: { source: 0, offset: 0 },
    generated: 0,
    calls: 0,
    batches: 0,
    warnings: [],
    save: jest.fn().mockResolvedValue(),
  };
  Job.findById.mockResolvedValue(job);
  Question.find.mockImplementation(() => query([]));
  Draft.find.mockReturnValue(query([]));
  provider.generate
    .mockResolvedValueOnce({
      questions: Array.from({ length: 10 }, (_, i) => ({
        ...question(),
        originalNumber: String(i),
        warnings: [],
      })),
      warnings: [],
      hasMore: false,
    })
    .mockRejectedValueOnce(new Error('bad response'));
  await service.processJob(jobId);
  expect(job.generated).toBe(10);
  expect(job.status).toBe('failed');
  expect(Draft.updateOne).toHaveBeenCalledTimes(10);
});
