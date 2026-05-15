import mongoose, { Schema, Document, Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { generateSerialNumber } from '../utils/autoSerialNumber';
import { InstituteType, SubscriptionPlan } from '../types/core';

export interface ICollege extends Document {
  srNo: string;
  name: string;
  email: string;
  password?: string;
  instituteType: InstituteType;
  contactInfo: {
    phone: string;
    alternatePhone?: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
  };
  registrationInfo: {
    registrationNumber?: string;
    registrationDate?: Date;
    licenseNumber?: string;
    taxId?: string;
  };
  settings: {
    logo?: string;
    theme: {
      primaryColor: string;
      secondaryColor: string;
    };
    currency: string;
    timezone: string;
  };
  subscription: {
    plan: SubscriptionPlan;
    startDate?: Date;
    endDate?: Date;
    isActive: boolean;
  };
  isActive: boolean;
  lastLogin?: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const collegeSchema = new Schema<ICollege>({
  srNo: { type: String, unique: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  instituteType: { type: String, enum: ['school', 'college', 'academy', 'short_course'], required: true },
  contactInfo: {
    phone: { type: String, required: true },
    alternatePhone: String,
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String
    }
  },
  registrationInfo: {
    registrationNumber: String,
    registrationDate: Date,
    licenseNumber: String,
    taxId: String
  },
  settings: {
    logo: String,
    theme: {
      primaryColor: { type: String, default: '#1976d2' },
      secondaryColor: { type: String, default: '#dc004e' }
    },
    currency: { type: String, default: 'USD' },
    timezone: { type: String, default: 'UTC' }
  },
  subscription: {
    plan: { type: String, enum: ['free', 'basic', 'premium', 'enterprise'], default: 'free' },
    startDate: Date,
    endDate: Date,
    isActive: { type: Boolean, default: true }
  },
  isActive: { type: Boolean, default: true },
  lastLogin: Date
}, {
  timestamps: true
});

// Hash password before saving
collegeSchema.pre('save', async function(this: ICollege, next) {
  if (!this.isModified('password')) return next();
  if (this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

// Compare password method
collegeSchema.methods.comparePassword = async function(this: ICollege, candidatePassword: string): Promise<boolean> {
  if (!candidatePassword || !this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate SR No
collegeSchema.pre('save', async function(this: ICollege, next) {
  if (!this.srNo) {
    try {
      this.srNo = await (generateSerialNumber as any)('COL');
    } catch (error) {
      this.srNo = `COL-${Date.now().toString().slice(-6)}`;
    }
  }
  next();
});

const College: Model<ICollege> = mongoose.models.College || mongoose.model<ICollege>('College', collegeSchema);
export default College;
