const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    instituteId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    requestId: { type: String, required: true },
    mode: { type: String, enum: ['scan', 'generate'], required: true },
    status: {
      type: String,
      enum: ['queued', 'processing', 'review', 'failed'],
      default: 'queued',
    },
    settings: { type: mongoose.Schema.Types.Mixed, required: true },
    sources: { type: [mongoose.Schema.Types.Mixed], default: [] },
    cursor: {
      source: { type: Number, default: 0 },
      offset: { type: Number, default: 0 },
    },
    generated: { type: Number, default: 0 },
    calls: { type: Number, default: 0 },
    batches: { type: Number, default: 0 },
    batchSize: { type: Number, default: 10 },
    warnings: { type: [String], default: [] },
    error: { type: String, default: '' },
    retryable: { type: Boolean, default: true },
  },
  { timestamps: true },
);
schema.index({ instituteId: 1, requestId: 1 }, { unique: true });
module.exports = mongoose.model('AiQuestionJob', schema);
