const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/notifications.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const asyncHandler = require('../utils/asyncHandler');
const router = express.Router();
const id = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) });
router.use(authenticate);
const Settings = require('../models/NotificationSettings');
const Device = require('../models/DeviceToken');
const Notification = require('../models/Notification');
router.get('/settings', asyncHandler(async (req, res) => {
  res.json({ data: await Settings.findOne({ instituteId: req.user.instituteId }).lean() || { enabled: true, examPublished: true, resultPublished: true } });
}));
router.patch('/settings', authorize('admin'), validate(z.object({ enabled: z.boolean(), examPublished: z.boolean(), resultPublished: z.boolean() }).strict()), asyncHandler(async (req, res) => {
  res.json({ data: await Settings.findOneAndUpdate({ instituteId: req.user.instituteId }, { $set: req.body }, { upsert: true, new: true, runValidators: true }) });
}));
router.post('/devices', validate(z.object({ token: z.string().min(20).max(4096) })), asyncHandler(async (req, res) => {
  await Device.findOneAndUpdate({ token: req.body.token }, { userId: req.user._id, instituteId: req.user.instituteId }, { upsert: true });
  require('../config/logger').info({ role: req.user.role }, 'Push device registered for authenticated account');
  res.json({ data: { registered: true } });
}));
router.delete('/devices', validate(z.object({ token: z.string().min(20).max(4096) })), asyncHandler(async (req, res) => {
  await Device.deleteOne({ token: req.body.token, userId: req.user._id, instituteId: req.user.instituteId });
  res.sendStatus(204);
}));
router.patch('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipientId: req.user._id, instituteId: req.user.instituteId, readAt: null }, { readAt: new Date() });
  res.json({ data: { success: true } });
}));
router.get('/unread-count', asyncHandler(async (req, res) => {
  res.json({ data: await Notification.countDocuments({ recipientId: req.user._id, instituteId: req.user.instituteId, readAt: null }) });
}));
router.get('/', asyncHandler(controller.mine));
router.patch('/:id/read', validate(id, 'params'), asyncHandler(controller.read));
router.post('/announcement', authorize('admin'), validate(z.object({ title: z.string().min(2).max(160), body: z.string().min(1).max(2000), type: z.enum(['announcement', 'exam', 'assignment', 'fee', 'result']).default('announcement'), roles: z.array(z.enum(['admin', 'teacher', 'student'])).min(1) })), asyncHandler(controller.announce));
module.exports = router;
