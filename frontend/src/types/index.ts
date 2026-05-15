export interface User {
  id: string;
  email: string;
  role: 'super_admin' | 'admin' | 'teacher' | 'accountant' | 'student';
  tenantId: string;
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
  };
}

export interface Student {
  id: string;
  srNo: string;
  personalInfo: {
    fullName: string;
    dateOfBirth: string;
    gender: string;
  };
  academicInfo: {
    status: string;
    courseId?: string;
  };
  feeInfo: {
    totalFee: number;
    paidFee: number;
    pendingFee: number;
  };
}
