process.env.NODE_ENV = 'test';
jest.mock('../src/services/aiQuestions.service', () => ({
  create: jest.fn(),
  detail: jest.fn(),
  edit: jest.fn(),
  commit: jest.fn(),
  retry: jest.fn(),
}));
jest.mock('../src/models/User', () => ({ findOne: jest.fn() }));
const jwt = require('jsonwebtoken');
const request = require('supertest');
const express = require('express');
const app = express();
app.use(express.json());
app.use((req, res, next) => { req.log = { error: jest.fn() }; next(); });
app.use('/api/admin/ai/questions', require('../src/middleware/authenticate'), require('../src/middleware/authorize')('admin'), require('../src/routes/admin/aiQuestions.routes'));
app.use(require('../src/middleware/errorHandler'));
const env = require('../src/config/env');
const User = require('../src/models/User');
const service = require('../src/services/aiQuestions.service');
const instituteId = '66f000000000000000000010';
const userId = '66f000000000000000000001';
const payload = {
  requestId: '04f2a5c9-2fb7-44d0-9ba2-5a560ecbe315',
  mode: 'generate',
  subjectId: '66f000000000000000000020',
  chapterId: '66f000000000000000000030',
  topic: 'Algebra',
  difficulty: 'easy',
  count: 50,
};
const token = jwt.sign({}, env.jwtAccessSecret, {
  subject: userId,
  expiresIn: '5m',
});
test('requires authentication for AI jobs', async () => {
  await request(app)
    .post('/api/admin/ai/questions/jobs')
    .send(payload)
    .expect(401);
  expect(service.create).not.toHaveBeenCalled();
});
test('teachers cannot use the admin AI endpoints', async () => {
  User.findOne.mockResolvedValue({ _id: userId, instituteId, role: 'teacher' });
  await request(app)
    .post('/api/admin/ai/questions/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send(payload)
    .expect(403);
  expect(service.create).not.toHaveBeenCalled();
});
test('job creation uses the authenticated institute and user', async () => {
  User.findOne.mockResolvedValue({ _id: userId, instituteId, role: 'admin' });
  service.create.mockResolvedValue({ _id: 'job', status: 'queued' });
  await request(app)
    .post('/api/admin/ai/questions/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send(payload)
    .expect(202);
  expect(service.create).toHaveBeenCalledWith(
    instituteId,
    userId,
    expect.objectContaining({ count: 50 }),
  );
});
test('client cannot override institute ownership', async () => {
  User.findOne.mockResolvedValue({ _id: userId, instituteId, role: 'admin' });
  await request(app)
    .post('/api/admin/ai/questions/jobs')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...payload, instituteId: 'other' })
    .expect(400);
  expect(service.create).not.toHaveBeenCalled();
});
