import { ID, BaseDocument, TenantScoped, InstituteType } from './core';

export interface IStudent extends BaseDocument, TenantScoped {
  srNo: string;
  admissionNo: string;
  userId: ID;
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
  parentInfo: {
    fatherName: string;
    fatherPhone: string;
    motherName: string;
    motherPhone: string;
    guardianName?: string;
    guardianPhone?: string;
    guardianRelation?: string;
  };
  academicInfo: {
    instituteType: InstituteType;
    courseId?: ID;
    session?: string;
    admissionDate: Date;
    status: 'active' | 'inactive' | 'graduated' | 'transferred';
    admittedBy?: ID;
    admittedByName?: string;
  };
  feeInfo: {
    admissionFee: number;
    totalFee: number;
    paidFee: number;
    pendingFee: number;
    remainingFee: number;
    feeStructureId?: ID;
  };
}
