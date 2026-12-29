const Notification = require('../models/Notification');
const Settings = require('../models/NotificationSettings');
const User = require('../models/User');
const logger = require('../config/logger');

async function enabled(instituteId, event) {
  const settings = await Settings.findOne({ instituteId }).lean();
  return !settings || (settings.enabled && settings[event]);
}
async function publish(exam, event, recipients) {
  try {
    if (!await enabled(exam.instituteId, event)) {
      logger.info({ event, examId: String(exam._id) }, 'Publication notifications disabled by institute settings');
      return;
    }
    const filter = { instituteId: exam.instituteId, role: 'student', isActive: true, isDeleted: false };
    if (recipients) filter._id = { $in: recipients };
    else filter['studentProfile.batchId'] = exam.batchId;
    const users = await User.find(filter).select('_id').lean();
    logger.info({ event, examId: String(exam._id), recipientCount: users.length }, 'Publication notification recipients selected');
    for (const user of users) {
      const eventKey = `${event}-${exam._id}-${user._id}`;
      await Notification.updateOne({ eventKey }, { $setOnInsert: {
        eventKey, instituteId: exam.instituteId, recipientId: user._id,
        eventType: event, entityId: exam._id,
        title: event === 'examPublished' ? 'New exam published' : 'Result published',
        body: event === 'examPublished' ? `${exam.name} is available. Tap to view the exam.` : `${exam.name} results are available. Tap to view your result.`,
        type: event === 'examPublished' ? 'exam' : 'result', deliveryStatus: 'pending',
      } }, { upsert: true });
    }
    logger.info({ event, examId: String(exam._id), recipientCount: users.length }, 'Publication notification history saved; pending push delivery');
  } catch (error) { logger.error({ err: error }, 'Publication notification creation failed'); }
}
module.exports = { enabled, publish };
