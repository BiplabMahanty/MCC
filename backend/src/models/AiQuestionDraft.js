const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    instituteId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    sourceKey: { type: String, required: true },
    sourceIndex: Number,
    originalNumber: String,
    question: { type: mongoose.Schema.Types.Mixed, required: true },
    warnings: { type: [String], default: [] },
    reviewed: { type: Boolean, default: false },
    discarded: { type: Boolean, default: false },
    savedQuestionId: mongoose.Schema.Types.ObjectId,
    revision: { type: Number, default: 0 },
    committingUntil: Date,
  },
  { timestamps: true },
);
schema.index({ jobId: 1, sourceKey: 1 }, { unique: true });
module.exports = mongoose.model('AiQuestionDraft', schema);
