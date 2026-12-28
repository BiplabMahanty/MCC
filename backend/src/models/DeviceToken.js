const mongoose = require('mongoose');
module.exports = mongoose.model('DeviceToken', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  instituteId: { type: mongoose.Schema.Types.ObjectId, required: true },
  token: { type: String, required: true, unique: true },
}, { timestamps: true }));
