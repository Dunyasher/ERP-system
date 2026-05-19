const mongoose = require('mongoose');

const classOverrideSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  monthlyFee: Number,
  examFee: Number,
  transportFee: Number,
  annualFee: Number
}, { _id: false });

const studentOverrideSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  monthlyFee: Number,
  discountAmount: {
    type: Number,
    default: 0
  },
  scholarshipPercentage: {
    type: Number,
    default: 0
  }
}, { _id: false });

const feeSettingsSchema = new mongoose.Schema({
  collegeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'College',
    required: true,
    index: true,
    unique: true
  },
  isAutoGenerationEnabled: {
    type: Boolean,
    default: true
  },
  autoGenerationDate: {
    type: Number,
    default: 1,
    min: 1,
    max: 28
  },
  defaultMonthlyFee: {
    type: Number,
    default: 5000,
    min: 0
  },
  defaultExamFee: {
    type: Number,
    default: 0,
    min: 0
  },
  defaultTransportFee: {
    type: Number,
    default: 0,
    min: 0
  },
  defaultFineCharges: {
    type: Number,
    default: 100,
    min: 0
  },
  defaultAnnualFee: {
    type: Number,
    default: 0,
    min: 0
  },
  classOverrides: [classOverrideSchema],
  studentOverrides: [studentOverrideSchema]
}, {
  timestamps: true
});

module.exports = mongoose.model('FeeSettings', feeSettingsSchema);
