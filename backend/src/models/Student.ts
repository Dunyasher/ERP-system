import mongoose, { Schema, Model } from 'mongoose';
import { IStudent } from '../types/student';

const studentSchema = new Schema<IStudent>({
  tenantId: {
    type: Schema.Types.ObjectId,
    ref: 'College',
    required: true,
    index: true
  },
  srNo: { type: String, unique: true },
  admissionNo: { type: String },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  personalInfo: {
    fullName: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    gender: { type: String, enum: ['male', 'female', 'other'], required: true },
    photo: String,
    bloodGroup: String,
    nationality: String
  },
  contactInfo: {
    phone: String,
    email: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  academicInfo: {
    instituteType: { type: String, enum: ['school', 'college', 'academy', 'short_course'], required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
    admissionDate: { type: Date, default: Date.now },
    status: { type: String, enum: ['active', 'inactive', 'graduated', 'transferred'], default: 'active' },
    admittedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    admittedByName: String
  },
  feeInfo: {
    admissionFee: { type: Number, default: 0 },
    totalFee: { type: Number, required: true },
    paidFee: { type: Number, default: 0 },
    pendingFee: Number,
    remainingFee: Number
  }
}, {
  timestamps: true
});

// Multi-tenant index
studentSchema.index({ admissionNo: 1, tenantId: 1 }, { unique: true, sparse: true });

// Auto-calculate fees
studentSchema.pre('save', function(this: IStudent, next) {
  this.feeInfo.pendingFee = (this.feeInfo.totalFee || 0) - (this.feeInfo.paidFee || 0);
  this.feeInfo.remainingFee = this.feeInfo.pendingFee + (this.feeInfo.admissionFee || 0);
  next();
});

const Student: Model<IStudent> = mongoose.models.Student || mongoose.model<IStudent>('Student', studentSchema);
export default Student;
