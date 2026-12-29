const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  _id: String,
  spent: { type: Number, default: 0 },
  reserved: { type: Number, default: 0 },
});
const usageSchema = new mongoose.Schema(
  {
    instituteId: { type: mongoose.Schema.Types.ObjectId, index: true },
    jobId: mongoose.Schema.Types.ObjectId,
    month: String,
    model: String,
    inputTokens: Number,
    outputTokens: Number,
    cost: Number,
    state: {
      type: String,
      enum: ['reserved', 'completed', 'uncertain', 'rejected'],
    },
    reservation: Number,
  },
  { timestamps: true },
);
module.exports = {
  AiBudget: mongoose.model('AiBudget', budgetSchema),
  AiUsage: mongoose.model('AiUsage', usageSchema),
};
