const mongoose = require('mongoose');
module.exports = mongoose.model('NotificationSettings', new mongoose.Schema({
  instituteId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  enabled: { type: Boolean, default: true },
  examPublished: { type: Boolean, default: true },
  resultPublished: { type: Boolean, default: true },
}, { timestamps: true }));
