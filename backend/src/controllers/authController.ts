import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import College from '../models/College';
import { CustomError } from '../middlewares/errorHandler';
import { IJwtPayload } from '../types/user';

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

/**
 * Generate JWT Token
 */
const generateToken = (payload: IJwtPayload): string => {
  const secret = process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_this_in_production';
  const expire = process.env.JWT_EXPIRE || '7d';
  return jwt.sign(payload, secret, { expiresIn: expire as any });
};

/**
 * Login User (College-specific)
 */
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    console.log(`🔑 Login Attempt: email=${email}, hasPassword=${!!password}`);

    if (!email || !password) {
      const err: CustomError = new Error('Email and password are required');
      err.statusCode = 400;
      return next(err);
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    
    if (!user || !(await user.comparePassword(password))) {
      const err: CustomError = new Error('Invalid credentials');
      err.statusCode = 401;
      return next(err);
    }

    if (!user.isActive) {
      const err: CustomError = new Error('User account is inactive');
      err.statusCode = 403;
      return next(err);
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate token with tenantId
    const token = generateToken({
      userId: (user._id as any).toString(),
      tenantId: (user.tenantId as any)?.toString() || '',
      role: user.role
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        profile: user.profile
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile
 */
export const getMe = async (req: any, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.user.userId).populate('tenantId', 'name email settings');
    
    if (!user) {
      const err: CustomError = new Error('User not found');
      err.statusCode = 404;
      return next(err);
    }

    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * College Registration
 */
export const registerCollege = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password, phone, instituteType } = req.body;

    const existingCollege = await College.findOne({ email });
    if (existingCollege) {
      const err: CustomError = new Error('College with this email already exists');
      err.statusCode = 400;
      return next(err);
    }

    const college = await College.create({
      name,
      email,
      password,
      instituteType,
      contactInfo: { phone, address: {} }
    });

    // Create primary admin user for this college
    const adminUser = await User.create({
      email: `${email.split('@')[0]}_admin@${email.split('@')[1]}`,
      password,
      role: 'admin',
      tenantId: college._id,
      profile: { firstName: 'Admin', lastName: name }
    });

    const token = generateToken({
      userId: (adminUser._id as any).toString(),
      tenantId: (college._id as any).toString(),
      role: 'admin'
    });

    res.status(201).json({
      success: true,
      token,
      college: { id: college._id, name: college.name },
      user: { id: adminUser._id, email: adminUser.email }
    });
  } catch (error) {
    next(error);
  }
};
