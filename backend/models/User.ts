import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { generateSerialNumber } from '../utils/autoSerialNumber';
import { IUser } from '../types/core';

export interface IUserDocument extends IUser, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUserDocument>({
  srNo: {
    type: String,
    unique: true
  },
  collegeId: {
    type: Schema.Types.ObjectId,
    ref: 'College',
    required: function(this: IUserDocument) {
      return this.role !== 'super_admin';
    },
    index: true
  },
  permissions: {
    manageStudents: { type: Boolean, default: false },
    manageTeachers: { type: Boolean, default: false },
    manageCourses: { type: Boolean, default: false },
    manageFees: { type: Boolean, default: false },
    manageAttendance: { type: Boolean, default: false },
    viewReports: { type: Boolean, default: false },
    manageSettings: { type: Boolean, default: false },
    manageUsers: { type: Boolean, default: false }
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
  tempPassword: {
    type: String,
    select: false
  },
  role: {
    type: String,
    enum: ['super_admin', 'admin', 'teacher', 'accountant', 'student', 'sweeper', 'security'],
    default: 'student'
  },
  uniqueId: {
    type: String,
    unique: true,
    sparse: true
  },
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    address: String,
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
  },
  lastLogin: Date
}, {
  timestamps: true
});

// Compound index to ensure email is unique per college (sparse for super_admin)
userSchema.index({ email: 1, collegeId: 1 }, { unique: true, sparse: true });

// Hash password before saving
userSchema.pre('save', async function(this: IUserDocument, next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(this: IUserDocument, candidatePassword: string): Promise<boolean> {
  if (!candidatePassword || !this.password) {
    return false;
  }
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    console.error('Error comparing password:', error);
    return false;
  }
};

// Generate SR No and Unique ID before saving
userSchema.pre('save', async function(this: IUserDocument, next) {
  try {
    if (!this.srNo) {
      const prefix = this.role === 'teacher' ? 'TEA' : 
                     this.role === 'accountant' ? 'ACC' : 
                     this.role === 'student' ? 'STU' : 'USR';
      try {
        this.srNo = await (generateSerialNumber as any)(prefix);
      } catch (srError) {
        console.error('Error generating User SR No:', srError);
        this.srNo = `${prefix}-${Date.now().toString().slice(-6)}`;
      }
    }
    
    if ((this.role === 'teacher' || this.role === 'accountant') && !this.uniqueId) {
      const idPrefix = this.role === 'teacher' ? 'TID' : 'AID';
      try {
        this.uniqueId = await (generateSerialNumber as any)(idPrefix);
      } catch (idError) {
        console.error('Error generating Unique ID:', idError);
        this.uniqueId = `${idPrefix}-${Date.now().toString().slice(-6)}`;
      }
    }
    
    next();
  } catch (error) {
    console.error('Error in user pre-save hook:', error);
    next();
  }
});

const User: Model<IUserDocument> = mongoose.models.User || mongoose.model<IUserDocument>('User', userSchema);
export default User;
