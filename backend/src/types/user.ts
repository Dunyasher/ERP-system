import { Document, Types } from 'mongoose';

/**
 * Multi-tenant base interface
 */
export interface ITenantScoped {
  tenantId: string | Types.ObjectId; // Mapping to collegeId
}

export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'accountant' | 'student' | 'sweeper' | 'security';

export interface IUser extends Document, ITenantScoped {
  email: string;
  password?: string;
  role: UserRole;
  isActive: boolean;
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
    photo?: string;
    dateOfBirth?: Date;
    gender?: 'male' | 'female' | 'other';
  };
  permissions: {
    manageStudents: boolean;
    manageTeachers: boolean;
    manageCourses: boolean;
    manageFees: boolean;
    manageAttendance: boolean;
    viewReports: boolean;
    manageSettings: boolean;
    manageUsers: boolean;
  };
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IJwtPayload {
  userId: string;
  tenantId: string;
  role: string;
}
