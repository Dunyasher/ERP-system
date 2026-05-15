import mongoose, { Schema, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IUser } from '../types/user';

const userSchema = new Schema<IUser>({
  // Keep legacy payload compatibility: some routes still send collegeId.
  collegeId: {
    type: Schema.Types.ObjectId,
    ref: 'College',
    index: true
  },
  tenantId: {
    type: Schema.Types.ObjectId,
    ref: 'College',
    required: function(this: any) {
      // tenantId is only required if NOT a super_admin
      return this && this.role !== 'super_admin';
    },
    index: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['super_admin', 'admin', 'teacher', 'accountant', 'student', 'sweeper', 'security'],
    default: 'student'
  },
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    photo: String,
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    }
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Normalize tenant/college identifiers before validation.
userSchema.pre('validate', function(this: any, next) {
  if (!this.tenantId && this.collegeId) {
    this.tenantId = this.collegeId;
  }
  if (!this.collegeId && this.tenantId) {
    this.collegeId = this.tenantId;
  }
  next();
});

// Multi-tenant unique index: email must be unique WITHIN a tenant
userSchema.index({ email: 1, tenantId: 1 }, { unique: true, sparse: true });

// Hash password before saving
userSchema.pre('save', async function(this: IUser, next) {
  if (!this.isModified('password')) return next();
  if (this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(this: IUser, candidatePassword: string): Promise<boolean> {
  if (!candidatePassword || !this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', userSchema);
export default User;
