import { Document, Types } from 'mongoose';
import { ITenantScoped } from './user';

export interface IStudent extends Document, ITenantScoped {
  srNo: string;
  admissionNo: string;
  rollNo?: string;
  userId: Types.ObjectId;
  personalInfo: {
    fullName: string;
    dateOfBirth: Date;
    gender: 'male' | 'female' | 'other';
    photo?: string;
    bloodGroup?: string;
    nationality?: string;
  };
  contactInfo: {
    phone: string;
    email: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
  };
  academicInfo: {
    instituteType: 'school' | 'college' | 'academy' | 'short_course';
    courseId?: Types.ObjectId;
    session?: string;
    admissionDate: Date;
    status: 'active' | 'inactive' | 'graduated' | 'transferred';
    admittedBy?: Types.ObjectId;
    admittedByName?: string;
  };
  feeInfo: {
    admissionFee: number;
    totalFee: number;
    paidFee: number;
    pendingFee: number;
    remainingFee: number;
    feeStructureId?: Types.ObjectId;
  };
  calculatePendingFee(): number;
}
