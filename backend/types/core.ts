import { Types } from 'mongoose';

/**
 * Common ID type used across the system
 */
export type ID = string | Types.ObjectId;

/**
 * Roles available in the system
 */
export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'accountant' | 'student' | 'sweeper' | 'security';

/**
 * Institute types
 */
export type InstituteType = 'school' | 'college' | 'academy' | 'short_course';

/**
 * Subscription plans
 */
export type SubscriptionPlan = 'free' | 'basic' | 'premium' | 'enterprise';

/**
 * Base document fields for all models
 */
export interface BaseDocument {
  _id: ID;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Multi-tenant interface
 */
export interface TenantScoped {
  collegeId: ID;
}

/**
 * User Interface
 */
export interface IUser extends BaseDocument, TenantScoped {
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
}

/**
 * JWT Payload structure
 */
export interface IJwtPayload {
  id: string;
  role: UserRole;
  collegeId?: string;
}
