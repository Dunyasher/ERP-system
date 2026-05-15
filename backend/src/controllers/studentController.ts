import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, buildTenantQuery } from '../middlewares/tenantFilter';
import Student from '../models/Student';
import { CustomError } from '../middlewares/errorHandler';

/**
 * Get all students (Filtered by Tenant)
 */
export const getStudents = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const query = buildTenantQuery(req);
    const students = await Student.find(query).populate('userId', 'email profile');
    
    res.json({
      success: true,
      count: students.length,
      data: students
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single student
 */
export const getStudentById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const query = buildTenantQuery(req, { _id: req.params.id });
    const student = await Student.findOne(query).populate('userId', 'email profile');

    if (!student) {
      const err: CustomError = new Error('Student not found or access denied');
      err.statusCode = 404;
      return next(err);
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new student
 */
export const createStudent = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    // Inject tenantId from authenticated user
    req.body.tenantId = req.tenantId;

    const student = await Student.create(req.body);

    res.status(201).json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update student
 */
export const updateStudent = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const query = buildTenantQuery(req, { _id: req.params.id });
    
    const student = await Student.findOneAndUpdate(query, req.body, {
      new: true,
      runValidators: true
    });

    if (!student) {
      const err: CustomError = new Error('Student not found or access denied');
      err.statusCode = 404;
      return next(err);
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete student
 */
export const deleteStudent = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const query = buildTenantQuery(req, { _id: req.params.id });
    const student = await Student.findOneAndDelete(query);

    if (!student) {
      const err: CustomError = new Error('Student not found or access denied');
      err.statusCode = 404;
      return next(err);
    }

    res.json({
      success: true,
      message: 'Student deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
