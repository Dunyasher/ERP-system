import express from 'express';
import Student from '../models/Student';
import { authenticate, authorize } from '../middlewares/auth';
import { tenantFilter } from '../middlewares/tenantFilter';

const router = express.Router();

router.use(authenticate);

// Minimal TS dashboard endpoint compatible with frontend expectations.
router.get('/admin', authorize('admin', 'super_admin'), tenantFilter, async (req: any, res, next) => {
  try {
    const baseQuery = req.tenantId ? { tenantId: req.tenantId } : {};
    const students = await Student.find(baseQuery)
      .select('academicInfo.instituteType feeInfo.totalFee feeInfo.paidFee feeInfo.pendingFee feeInfo.remainingFee')
      .lean();

    const totalStudents = students.length;
    const activeStudents = students.filter((s: any) => s?.academicInfo?.status === 'active').length;
    const totalFeeAmount = students.reduce((sum: number, s: any) => sum + (s?.feeInfo?.totalFee || 0), 0);
    const amountCollected = students.reduce((sum: number, s: any) => sum + (s?.feeInfo?.paidFee || 0), 0);
    const pendingFromStudents = Math.max(0, totalFeeAmount - amountCollected);

    const deptMap: Record<string, number> = {};
    students.forEach((s: any) => {
      const name = s?.academicInfo?.instituteType || 'Uncategorized';
      deptMap[name] = (deptMap[name] || 0) + 1;
    });

    const departmentBreakdown = Object.entries(deptMap).map(([name, count]) => ({ name, count }));

    res.json({
      totalStudents,
      totalTeachers: 0,
      totalCourses: 0,
      activeStudents,
      totalRevenue: amountCollected,
      pendingFees: pendingFromStudents,
      departmentBreakdown,
      totalFeeAmount,
      amountCollected,
      monthlyIncome: 0,
      todayIncome: 0,
      totalIncomeThisYear: 0,
      monthlyExpenses: 0,
      todayExpenses: 0,
      totalExpenseThisYear: 0,
      profitThisMonth: 0,
      duesAmount: pendingFromStudents,
      duesCount: students.filter((s: any) => (s?.feeInfo?.pendingFee || s?.feeInfo?.remainingFee || 0) > 0).length,
      netBalance: 0,
      admissionsThisMonth: 0,
      admissionsToday: 0,
      recentAdmissions: [],
      monthlyFinancialSummary: []
    });
  } catch (error) {
    next(error);
  }
});

export default router;
