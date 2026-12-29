const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const { getApps, initializeApp, applicationDefault } = require('firebase-admin/app');
const { getMessaging } = require('firebase-admin/messaging');
const Notification = require('../models/Notification');
const DeviceToken = require('../models/DeviceToken');
const Exam = require('../models/Exam');
const Result = require('../models/Result');
const User = require('../models/User');
const { enabled } = require('../services/publicationNotifications.service');
const { queueNotification } = require('../queues/notificationQueue');
const env = require('../config/env');
const logger = require('../config/logger');
const fs = require('node:fs');

function startNotificationWorker() {
  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const credentialsPresent = Boolean(credentialPath && fs.existsSync(credentialPath));
  logger.info({ credentialsConfigured: Boolean(credentialPath), credentialFileExists: credentialsPresent }, 'Notification worker starting');
  if (!credentialPath) logger.warn('Push delivery paused: GOOGLE_APPLICATION_CREDENTIALS is missing. In-app history still works.');
  else if (!credentialsPresent) logger.warn('Firebase credential file does not exist at the configured path');
  const connection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  const worker = new Worker('notifications', async ({ data }) => {
    const item = await Notification.findById(data.notificationId);
    if (!item?.eventType || item.deliveryStatus !== 'pending') return;
    const logContext = { notificationId: String(item._id), event: item.eventType };
    logger.info(logContext, 'Push delivery started');
    const exam = await Exam.findById(item.entityId).lean();
    const recipient = await User.findOne({ _id: item.recipientId, instituteId: item.instituteId, role: 'student', isActive: true, isDeleted: false }).lean();
    const valid = recipient && exam && String(exam.instituteId) === String(item.instituteId) && String(recipient.studentProfile?.batchId) === String(exam.batchId) && !exam.isDeleted && exam.status === 'published' &&
      (item.eventType !== 'resultPublished' || await Result.exists({ examId: item.entityId, studentId: item.recipientId, instituteId: item.instituteId, isPublished: true }));
    if (!valid || !await enabled(item.instituteId, item.eventType)) {
      logger.info({ ...logContext, eligible: Boolean(valid) }, 'Push skipped: eligibility or notification settings');
      item.deliveryStatus = 'skipped'; await item.save(); return;
    }
    if (!getApps().length) initializeApp({ credential: applicationDefault() });
    const devices = await DeviceToken.find({ userId: item.recipientId, instituteId: item.instituteId }).lean();
    logger.info({ ...logContext, deviceCount: devices.length }, 'Push devices selected');
    if (!devices.length) {
      item.deliveryStatus = 'skipped'; await item.save();
      logger.warn(logContext, 'Push skipped: student has no registered device. Open the app, log in and allow notifications.');
      return;
    }
    for (const device of devices) {
      if (item.deliveredDevices.includes(String(device._id))) continue;
      try {
        await getMessaging().send({ token: device.token,
          notification: { title: item.title, body: item.body },
          data: { notificationId: String(item._id), eventType: item.eventType, examId: String(item.entityId), recipientId: String(item.recipientId) },
          android: { priority: 'high', notification: { tag: String(item._id), sound: 'default' } },
        });
        item.deliveredDevices.push(String(device._id)); await item.save();
        logger.info(logContext, 'Firebase accepted push message');
      } catch (error) {
        logger.warn({ ...logContext, code: error.code || 'UNKNOWN' }, 'Firebase push send failed');
        if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(error.code)) await DeviceToken.deleteOne({ _id: device._id });
        else throw error;
      }
    }
    item.deliveryStatus = 'sent'; item.sentAt = new Date(); await item.save();
  }, { connection });
  worker.on('error', error => logger.error({ err: error }, 'Notification worker error'));
  worker.on('failed', (job, error) => logger.error({ notificationId: job?.data?.notificationId, attemptsMade: job?.attemptsMade, code: error.code || 'UNKNOWN' }, 'Notification delivery job failed; inspect Firebase credentials, project permissions and connectivity'));
  let scanning = false;
  const recover = async () => {
    if (scanning || !process.env.GOOGLE_APPLICATION_CREDENTIALS) return;
    scanning = true;
    try {
      const pending = await Notification.find({ deliveryStatus: 'pending', eventType: { $exists: true } }).limit(500).select('_id').lean();
      if (pending.length) logger.info({ pendingCount: pending.length }, 'Queueing pending push notifications');
      for (const item of pending) await queueNotification({ notificationId: String(item._id) });
    } catch (error) { logger.error({ err: error }, 'Notification recovery failed'); }
    finally { scanning = false; }
  };
  const timer = setInterval(recover, 15000); timer.unref();
  void recover();
  return async () => { clearInterval(timer); await worker.close(); await connection.quit(); };
}
module.exports = { startNotificationWorker };
