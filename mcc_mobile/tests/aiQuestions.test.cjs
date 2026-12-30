/* global __dirname */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const { transformFileSync } = require('@babel/core');

function load(relative, modules = {}, globals = {}) {
  const filename = path.join(__dirname, '..', relative);
  const { code } = transformFileSync(filename, {
    configFile: false,
    babelrc: false,
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  const module = { exports: {} };
  vm.runInNewContext(
    code,
    {
      module,
      exports: module.exports,
      require: (name) => {
        if (!(name in modules))
          throw new Error(`Unexpected dependency ${name}`);
        return modules[name];
      },
      ...globals,
    },
    { filename },
  );
  return module.exports;
}
const plain = (value) => JSON.parse(JSON.stringify(value));
const utils = load('src/features/aiQuestions/utils.js');

test('setup accepts 50 generated questions but rejects missing chapters and invalid counts', () => {
  const settings = {
    subjectId: 'subject',
    chapterId: 'chapter',
    topic: 'Algebra',
    count: '50',
    language: 'Bengali',
  };
  assert.equal(utils.setupError(settings, 'generate', []), '');
  for (const count of ['0', '51', '1.5', 'invalid'])
    assert.notEqual(
      utils.setupError({ ...settings, count }, 'generate', []),
      '',
    );
  assert.notEqual(
    utils.setupError({ ...settings, chapterId: '' }, 'generate', []),
    '',
  );
});
test('scan requires a question page and limits images, not the question count', () => {
  const settings = {
    subjectId: 'subject',
    chapterId: 'chapter',
    topic: 'Algebra',
  };
  assert.notEqual(
    utils.setupError(settings, 'scan', [{ role: 'answerKey' }]),
    '',
  );
  assert.equal(utils.setupError(settings, 'scan', [{ role: 'page' }]), '');
  assert.notEqual(
    utils.setupError(settings, 'scan', [
      { role: 'page' },
      ...Array(3).fill({ role: 'answerKey' }),
    ]),
    '',
  );
  assert.notEqual(
    utils.setupError(settings, 'scan', Array(11).fill({ role: 'page' })),
    '',
  );
});
test('valid drafts are ready without review, but invalid, skipped and saved drafts are not', () => {
  const draft = { reviewed: true, errors: [] };
  assert.equal(utils.readyToSave(draft), true);
  assert.equal(utils.readyToSave({ ...draft, reviewed: false }), true);
  assert.equal(
    utils.draftStatus({ ...draft, reviewed: false }),
    'Ready to save',
  );
  assert.equal(
    utils.draftStatus({ errors: ['Missing answer'] }),
    'Needs correction',
  );
  for (const override of [
    { errors: ['Missing answer'] },
    { discarded: true },
    { savedQuestionId: 'saved' },
  ])
    assert.equal(utils.readyToSave({ ...draft, ...override }), false);
});
test('saving more than 100 drafts uses bounded batches with no lost identifiers', () => {
  const ids = Array.from({ length: 245 }, (_, index) => String(index));
  const result = utils.batches(ids);
  assert.deepEqual(plain(result.map((batch) => batch.length)), [100, 100, 45]);
  assert.deepEqual(plain(result.flat()), ids);
});
test('request identifiers satisfy the backend UUID contract', () => {
  assert.match(
    utils.newRequestId(),
    /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
  );
});
test('API adapter sends authenticated draft edits with only accepted fields', async () => {
  const calls = [];
  const api = load('src/features/aiQuestions/services/aiQuestionsApi.js', {
    '../../../services/apiClient': {
      apiRequest: async (...args) => {
        calls.push(args);
        return { data: { ok: true } };
      },
    },
    '../../admin/services/adminApi': { listEntities: () => {} },
  });
  const question = {
    subjectId: 'subject',
    chapterId: 'chapter',
    correctOptionIndex: null,
  };
  await api.saveAiDraft('job', {
    _id: 'draft',
    revision: 2,
    question,
    reviewed: false,
    discarded: true,
    instituteId: 'do-not-send',
    savedQuestionId: 'do-not-send',
  });
  assert.equal(calls[0][0], '/admin/ai/questions/jobs/job/drafts/draft');
  assert.deepEqual(plain(calls[0][1]), {
    method: 'PATCH',
    body: { revision: 2, question, reviewed: false, discarded: true },
    auth: true,
  });
});
test('chapter options fetch every page, preserving subject filtering and abort signal', async () => {
  const calls = [];
  const signal = {};
  const api = load('src/features/aiQuestions/services/aiQuestionsApi.js', {
    '../../../services/apiClient': { apiRequest: () => {} },
    '../../admin/services/adminApi': {
      listEntities: async (...args) => {
        calls.push(args);
        return {
          data: [{ _id: String(args[1].page) }],
          pagination: { totalPages: 2 },
        };
      },
    },
  });
  assert.deepEqual(
    plain(await api.listAiOptions('chapters', 'subject', signal)),
    [{ _id: '1' }, { _id: '2' }],
  );
  assert.equal(calls.length, 2);
  assert.equal(calls[1][1].subjectId, 'subject');
  assert.equal(calls[1][2], signal);
});

class FakeFormData {
  constructor() {
    this.parts = [];
  }
  append(...args) {
    this.parts.push(args);
  }
}
class ApiError extends Error {
  constructor(message, details) {
    super(message);
    Object.assign(this, details);
  }
}
function imageApi(platform, fetch, apiRequest) {
  return load(
    'src/features/questions/services/questionsApi.js',
    {
      'react-native': { Platform: { OS: platform } },
      '../../../services/apiClient': { apiRequest, ApiError },
    },
    { fetch, FormData: FakeFormData, URLSearchParams },
  );
}
const signed = {
  data: {
    uploadUrl: 'https://upload.example.test',
    fields: { signature: 'test' },
    url: 'https://images.example.test/image',
    storageKey: 'test/image',
  },
};
test('Android uploads a native URI part instead of a browser Blob', async () => {
  const calls = [];
  const api = imageApi(
    'android',
    async (...args) => {
      calls.push(args);
      return { ok: true };
    },
    async (endpoint, options) => {
      assert.equal(options.auth, true);
      return signed;
    },
  );
  await api.uploadQuestionImage({
    uri: 'file:///photo.jpg',
    fileName: 'photo.jpg',
    mimeType: 'image/jpeg',
    fileSize: 1000,
  });
  assert.equal(calls.length, 1);
  assert.deepEqual(plain(calls[0][1].body.parts[1]), [
    'file',
    { uri: 'file:///photo.jpg', name: 'photo.jpg', type: 'image/jpeg' },
  ]);
  assert.equal(
    calls[0][1].headers,
    undefined,
    'multipart boundary must be set by the native fetch implementation',
  );
});
test('web image uploads keep Blob multipart support', async () => {
  const blob = { size: 200, type: 'image/png' };
  const calls = [];
  const api = imageApi(
    'web',
    async (...args) => {
      calls.push(args);
      return calls.length === 1
        ? { ok: true, blob: async () => blob }
        : { ok: true };
    },
    async () => signed,
  );
  await api.uploadQuestionImage({ uri: 'blob:photo', fileName: 'photo.png' });
  assert.equal(calls[1][1].body.parts[1][1], blob);
  assert.equal(calls[1][1].body.parts[1][2], 'photo.png');
});
test('oversized native images are rejected before upload signing or transmission', async () => {
  const unexpected = () => {
    throw new Error('Network should not run');
  };
  const api = imageApi('android', unexpected, unexpected);
  await assert.rejects(
    api.uploadQuestionImage({
      uri: 'file:///photo.jpg',
      mimeType: 'image/jpeg',
      fileSize: 6 * 1024 * 1024,
    }),
    (error) => error.code === 'INVALID_FILE_SIZE',
  );
});
