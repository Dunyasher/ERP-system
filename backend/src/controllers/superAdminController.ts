import { Request, Response, NextFunction } from 'express';
import College from '../models/College';
import User from '../models/User';
import Student from '../models/Student';
import { CustomError } from '../middlewares/errorHandler';

/**
 * Get Super Admin Dashboard Metrics
 */
export const getDashboardStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const colleges = await College.find({}).select('-password').lean();
    
    const totalColleges = colleges.length;
    const activeColleges = colleges.filter(c => c.isActive && c.subscription?.isActive).length;
    const trialColleges = colleges.filter(c => c.subscription?.plan === 'free').length;
    const blockedColleges = colleges.filter(c => !c.isActive).length;

    const admins = await User.find({ role: 'admin' }).lean();
    const totalAdmins = admins.length;
    const activeAdmins = admins.filter(a => a.isActive).length;

    const [totalStudents, totalTeachers] = await Promise.all([
      Student.countDocuments({}),
      Promise.resolve(0)
    ]);

    const collegesByPlan = {
      free: colleges.filter(c => c.subscription?.plan === 'free').length,
      basic: colleges.filter(c => c.subscription?.plan === 'basic').length,
      premium: colleges.filter(c => c.subscription?.plan === 'premium').length,
      enterprise: colleges.filter(c => c.subscription?.plan === 'enterprise').length
    };

    res.json({
      success: true,
      overview: {
        totalColleges,
        activeColleges,
        trialColleges,
        blockedColleges,
        expiredColleges: 0 
      },
      admins: {
        total: totalAdmins,
        active: activeAdmins,
        blocked: totalAdmins - activeAdmins
      },
      systemStats: {
        totalStudents,
        totalTeachers,
        totalCourses: 0,
        totalExpenses: 0
      },
      revenue: { thisMonth: 0 },
      subscriptions: { byPlan: collegesByPlan },
      alerts: {
        expiringSubscriptions: 0,
        blockedColleges,
        blockedAdmins: totalAdmins - activeAdmins
      },
      recentActivity: {
        newColleges: colleges.sort((a: any, b: any) => b.createdAt - a.createdAt).slice(0, 5)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all Institutes (Colleges)
 */
export const getInstitutes = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const colleges = await College.find({}).select('-password').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: colleges.length,
      institutes: colleges
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all platform Admins
 */
export const getAdmins = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const admins = await User.find({ role: 'admin' }).populate('tenantId', 'name email').sort({ createdAt: -1 });
    res.json({
      success: true,
      count: admins.length,
      admins
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all Payments
 */
export const getPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({
      success: true,
      payments: [],
      statistics: { total: 0 }
    });
  } catch (error) {
    next(error);
  }
};
