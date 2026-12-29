jest.mock('../models/Notification', () => ({ updateOne: jest.fn().mockResolvedValue({}) }));
jest.mock('../models/NotificationSettings', () => ({ findOne: jest.fn() }));
jest.mock('../models/User', () => ({ find: jest.fn() }));
jest.mock('../config/logger', () => ({ error: jest.fn(), info: jest.fn() }));
const Settings = require('../models/NotificationSettings');
const User = require('../models/User');
const Notification = require('../models/Notification');
const service = require('./publicationNotifications.service');
beforeEach(() => jest.clearAllMocks());
test('disabled institute prevents recipient lookup and notification creation', async () => {
  Settings.findOne.mockReturnValue({ lean: async () => ({ enabled: false, examPublished: true }) });
  await service.publish({ instituteId: 'institute', _id: 'exam' }, 'examPublished');
  expect(User.find).not.toHaveBeenCalled();
  expect(Notification.updateOne).not.toHaveBeenCalled();
});
test('exam notifications target only active students in the institute batch and use a stable event key', async () => {
  Settings.findOne.mockReturnValue({ lean: async () => null });
  User.find.mockReturnValue({ select: () => ({ lean: async () => [{ _id: 'student' }] }) });
  await service.publish({ instituteId: 'institute', _id: 'exam', batchId: 'batch', name: 'Math' }, 'examPublished');
  expect(User.find).toHaveBeenCalledWith({ instituteId: 'institute', role: 'student', isActive: true, isDeleted: false, 'studentProfile.batchId': 'batch' });
  expect(Notification.updateOne).toHaveBeenCalledWith({ eventKey: 'examPublished-exam-student' }, expect.any(Object), { upsert: true });
});
