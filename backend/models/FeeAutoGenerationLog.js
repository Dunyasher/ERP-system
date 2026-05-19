const mongoose = require('mongoose');

const feeAutoGenerationLogSchema = new mongoose.Schema({
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College',
    required: true,
    index: true
  },
  runDate: {
    type: Date,
    default: Date.now,
    index: true
  },
  month: {
    type: Number,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  studentsProcessed: {
    type: Number,
    default: 0
  },
  totalGeneratedAmount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['success', 'warning', 'error'],
    required: true
  },
  details: [String],
  triggeredBy: {
    type: String,
    enum: ['cron', 'manual'],
    default: 'cron'
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('FeeAutoGenerationLog', feeAutoGenerationLogSchema);
