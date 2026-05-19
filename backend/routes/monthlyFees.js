const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const FeeSettings = require('../models/FeeSettings');
const MonthlyFeeDue = require('../models/MonthlyFeeDue');
const FeeAutoGenerationLog = require('../models/FeeAutoGenerationLog');
const Student = require('../models/Student');
const Course = require('../models/Course');
const PaymentTransaction = require('../models/PaymentTransaction');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');
const { addCollegeFilter, requireCollegeId, buildCollegeQuery } = require('../middleware/collegeFilter');

// Helper to run auto-generation for a specific college, month, and year
const runAutoFeeGeneration = async (collegeId, month, year, triggeredBy = 'cron', adminId = null) => {
  const logDetails = [];
  let studentsProcessed = 0;
  let totalGeneratedAmount = 0;

  try {
    const settings = await FeeSettings.findOne({ collegeId });
    if (!settings) {
      logDetails.push('FeeSettings not found for college. Using defaults.');
    }

    const defaultMonthlyFee = settings?.defaultMonthlyFee ?? 5000;
    const defaultExamFee = settings?.defaultExamFee ?? 0;
    const defaultTransportFee = settings?.defaultTransportFee ?? 0;
    const defaultFineCharges = settings?.defaultFineCharges ?? 0;

    // Find all active and visible students for this college
    const students = await Student.find({
      collegeId,
      'academicInfo.status': 'active',
      visibilityStatus: { $ne: 'hidden' }
    }).populate('academicInfo.courseId');

    logDetails.push(`Found ${students.length} active students eligible for billing.`);

    // Due date is set to 10th of the target month
    const dueDate = new Date(year, month - 1, 10);

    for (const student of students) {
      // Check if due already exists for this month/year
      const existingDue = await MonthlyFeeDue.findOne({
        collegeId,
        studentId: student._id,
        month,
        year
      });

      if (existingDue) {
        logDetails.push(`Skipping student ${student.srNo} (${student.personalInfo?.fullName}): Fee already generated for ${month}/${year}.`);
        continue;
      }

      // Automatically Stop Short-Term Fees
      const activeCourse = student.academicInfo?.courses?.find(c => 
        c.status === 'active' && 
        c.courseId?.toString() === student.academicInfo.courseId?._id?.toString()
      );

      // Check if the current active course is a short course with a one-time fee
      if (student.academicInfo?.courseId?.fee?.type === 'one_time') {
        logDetails.push(`Skipping student ${student.srNo} (${student.personalInfo?.fullName}): Enrolled in a short course with a fixed one-time fee.`);
        continue;
      }

      if (activeCourse && activeCourse.billingEndDate) {
        const currentBillingPeriod = new Date(year, month - 1, 1);
        const cycleEndDate = new Date(activeCourse.billingEndDate);
        
        // If the current billing month/year is strictly after the billing cycle end date
        if (currentBillingPeriod > cycleEndDate) {
          logDetails.push(`Skipping student ${student.srNo} (${student.personalInfo?.fullName}): Billing cycle automatically ended on ${cycleEndDate.toLocaleDateString()}.`);
          continue;
        }
      }

      // Calculate carry forward previous dues
      const previousDues = await MonthlyFeeDue.find({
        collegeId,
        studentId: student._id,
        status: { $in: ['unpaid', 'partial', 'overdue'] },
        visibilityStatus: { $ne: 'hidden' },
        $or: [
          { year: { $lt: year } },
          { year: year, month: { $lt: month } }
        ]
      });

      const previousDueAmount = previousDues.reduce((sum, d) => sum + (d.remainingAmount || 0), 0);

      // Determine monthly fee based on overrides
      let monthlyFee = defaultMonthlyFee;
      let examFee = defaultExamFee;
      let transportFee = defaultTransportFee;

      // Check class override
      if (settings?.classOverrides && student.academicInfo?.courseId) {
        const classOverride = settings.classOverrides.find(co => co.courseId?.toString() === student.academicInfo.courseId._id?.toString());
        if (classOverride && classOverride.monthlyFee != null) {
          monthlyFee = classOverride.monthlyFee;
        }
        if (classOverride && classOverride.examFee != null) {
          examFee = classOverride.examFee;
        }
      }

      // Check student override
      let discountAmount = 0;
      let scholarshipAmount = 0;
      if (settings?.studentOverrides) {
        const studentOverride = settings.studentOverrides.find(so => so.studentId?.toString() === student._id.toString());
        if (studentOverride && studentOverride.monthlyFee != null) {
          monthlyFee = studentOverride.monthlyFee;
        }
        if (studentOverride && studentOverride.discountAmount) {
          discountAmount = studentOverride.discountAmount;
        }
        if (studentOverride && studentOverride.scholarshipPercentage) {
          scholarshipAmount = (monthlyFee * studentOverride.scholarshipPercentage) / 100;
        }
      }

      const totalAmount = Math.max(0, monthlyFee + examFee + transportFee + previousDueAmount - discountAmount - scholarshipAmount);

      const newDue = new MonthlyFeeDue({
        collegeId,
        studentId: student._id,
        month,
        year,
        dueDate,
        monthlyFeeAmount: monthlyFee,
        examFeeAmount: examFee,
        transportFeeAmount: transportFee,
        previousDueAmount,
        discountAmount,
        scholarshipAmount,
        totalAmount,
        remainingAmount: totalAmount,
        status: totalAmount === 0 ? 'paid' : 'unpaid',
        isAutoGenerated: true
      });

      await newDue.save();
      studentsProcessed++;
      totalGeneratedAmount += totalAmount;

      // Update student fee info totals
      if (!student.feeInfo) student.feeInfo = {};
      student.feeInfo.totalFee = (student.feeInfo.totalFee || 0) + (monthlyFee + examFee + transportFee);
      student.calculatePendingFee();
      await student.save();
    }

    logDetails.push(`Successfully generated dues for ${studentsProcessed} students. Total Generated: ${totalGeneratedAmount}`);

    const logEntry = new FeeAutoGenerationLog({
      collegeId,
      runDate: new Date(),
      month,
      year,
      studentsProcessed,
      totalGeneratedAmount,
      status: 'success',
      details: logDetails,
      triggeredBy,
      adminId
    });

    await logEntry.save();
    return { success: true, studentsProcessed, totalGeneratedAmount, logEntry };
  } catch (error) {
    console.error('Error during auto fee generation:', error);
    logDetails.push(`Error: ${error.message}`);
    const errLog = new FeeAutoGenerationLog({
      collegeId,
      runDate: new Date(),
      month,
      year,
      studentsProcessed,
      totalGeneratedAmount,
      status: 'error',
      details: logDetails,
      triggeredBy,
      adminId
    });
    await errLog.save();
    throw error;
  }
};

// 1. GET /api/monthly-fees/settings
router.get('/settings', authenticate, addCollegeFilter, async (req, res) => {
  try {
    const query = buildCollegeQuery(req);
    let settings = await FeeSettings.findOne(query)
      .populate('classOverrides.courseId', 'name')
      .populate('studentOverrides.studentId', 'personalInfo.fullName srNo rollNo');

    if (!settings && req.collegeId) {
      settings = await FeeSettings.create({
        collegeId: req.collegeId,
        isAutoGenerationEnabled: true,
        autoGenerationDate: 1,
        defaultMonthlyFee: 5000,
        classOverrides: [],
        studentOverrides: []
      });
    }

    res.json(settings || {});
  } catch (error) {
    console.error('Get fee settings error:', error);
    res.status(500).json({ message: 'Server error while fetching fee settings', error: error.message });
  }
});

// 2. PUT /api/monthly-fees/settings
router.put('/settings', authenticate, authorize('admin', 'super_admin'), addCollegeFilter, requireCollegeId, async (req, res) => {
  try {
    const { collegeId } = req.body;
    let settings = await FeeSettings.findOne({ collegeId });

    if (settings) {
      settings = await FeeSettings.findOneAndUpdate(
        { collegeId },
        { $set: req.body },
        { new: true, runValidators: true }
      ).populate('classOverrides.courseId', 'name')
       .populate('studentOverrides.studentId', 'personalInfo.fullName srNo rollNo');
    } else {
      settings = await FeeSettings.create(req.body);
    }

    res.json(settings);
  } catch (error) {
    console.error('Update fee settings error:', error);
    res.status(500).json({ message: 'Server error while updating fee settings', error: error.message });
  }
});

// 3. POST /api/monthly-fees/auto-generate (Trigger manual execution of auto-generation)
router.post('/auto-generate', authenticate, authorize('admin', 'super_admin', 'accountant'), addCollegeFilter, async (req, res) => {
  try {
    const { month, year } = req.body;
    const collegeId = req.collegeId;

    if (!collegeId) {
      return res.status(400).json({ message: 'College ID is required' });
    }

    const targetMonth = month ? parseInt(month) : new Date().getMonth() + 1;
    const targetYear = year ? parseInt(year) : new Date().getFullYear();

    const result = await runAutoFeeGeneration(collegeId, targetMonth, targetYear, 'manual', req.user._id);
    res.json({ message: 'Monthly fee generation completed successfully', result });
  } catch (error) {
    console.error('Manual trigger auto-generation error:', error);
    res.status(500).json({ message: 'Error generating monthly fees', error: error.message });
  }
});

// 4. GET /api/monthly-fees/dues
router.get('/dues', authenticate, addCollegeFilter, async (req, res) => {
  try {
    const { month, year, studentId, courseId, status, visibility } = req.query;
    const query = buildCollegeQuery(req);

    if (month) query.month = parseInt(month);
    if (year) query.year = parseInt(year);
    if (studentId) query.studentId = studentId;
    if (status) query.status = status;

    if (visibility === 'hidden') {
      query.visibilityStatus = 'hidden';
    } else if (visibility === 'all') {
      // Don't filter by visibility
    } else {
      query.visibilityStatus = 'visible'; // default
    }

    let dues = await MonthlyFeeDue.find(query)
      .populate({
        path: 'studentId',
        select: 'srNo admissionNo personalInfo contactInfo academicInfo rollNo',
        populate: { path: 'academicInfo.courseId', select: 'name' }
      })
      .sort({ year: -1, month: -1, dueDate: 1 });

    // Filter by courseId if requested
    if (courseId) {
      dues = dues.filter(d => d.studentId?.academicInfo?.courseId?._id?.toString() === courseId);
    }

    res.json(dues);
  } catch (error) {
    console.error('Get monthly dues error:', error);
    res.status(500).json({ message: 'Server error while fetching dues', error: error.message });
  }
});

// 5. POST /api/monthly-fees/dues/manual
router.post('/dues/manual', authenticate, authorize('admin', 'super_admin', 'accountant'), addCollegeFilter, requireCollegeId, async (req, res) => {
  try {
    const dueData = req.body;
    const newDue = new MonthlyFeeDue({
      ...dueData,
      collegeId: req.collegeId,
      isAutoGenerated: false
    });

    await newDue.save();

    // Update student fee totals
    if (newDue.studentId) {
      const student = await Student.findById(newDue.studentId);
      if (student) {
        student.feeInfo.totalFee = (student.feeInfo.totalFee || 0) + newDue.totalAmount;
        student.calculatePendingFee();
        await student.save();
      }
    }

    const populatedDue = await MonthlyFeeDue.findById(newDue._id)
      .populate('studentId', 'srNo personalInfo.fullName');

    res.status(201).json(populatedDue);
  } catch (error) {
    console.error('Create manual due error:', error);
    res.status(500).json({ message: 'Server error creating manual due', error: error.message });
  }
});

// 6. PUT /api/monthly-fees/dues/:id/pay
router.put('/dues/:id/pay', authenticate, authorize('admin', 'super_admin', 'accountant'), async (req, res) => {
  try {
    const { amountPaid, paymentMethod, paymentDate, notes } = req.body;
    const due = await MonthlyFeeDue.findById(req.params.id);

    if (!due) {
      return res.status(404).json({ message: 'Fee due record not found' });
    }

    const paid = parseFloat(amountPaid);
    if (isNaN(paid) || paid <= 0) {
      return res.status(400).json({ message: 'Valid payment amount required' });
    }

    const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
    const newPaidAmount = (due.paidAmount || 0) + paid;
    const newRemainingAmount = Math.max(0, due.totalAmount - newPaidAmount);

    due.paidAmount = newPaidAmount;
    due.remainingAmount = newRemainingAmount;

    if (newRemainingAmount === 0) {
      due.status = 'paid';
    } else {
      due.status = 'partial';
    }

    // Add receipt
    due.receipts.push({
      receiptNo,
      amountPaid: paid,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      paymentMethod: paymentMethod || 'cash',
      collectedBy: req.user._id,
      collectedByName: req.user.profile?.firstName ? `${req.user.profile.firstName} ${req.user.profile.lastName}` : req.user.email,
      notes
    });

    await due.save();

    // Create PaymentTransaction
    await PaymentTransaction.create({
      transactionNo: `TXN-${Date.now().toString().slice(-6)}`,
      collegeId: due.collegeId,
      studentId: due.studentId,
      amount: paid,
      paymentMethod: paymentMethod || 'cash',
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      collectedBy: req.user._id,
      collectedByName: req.user.profile?.firstName ? `${req.user.profile.firstName} ${req.user.profile.lastName}` : req.user.email,
      notes: `Payment for Month ${due.month}/${due.year} - Due #${due.dueNo}`
    });

    // Update Student fee totals
    const student = await Student.findById(due.studentId);
    if (student) {
      student.feeInfo.paidFee = (student.feeInfo.paidFee || 0) + paid;
      student.calculatePendingFee();
      await student.save();
    }

    const populatedDue = await MonthlyFeeDue.findById(due._id)
      .populate({
        path: 'studentId',
        select: 'srNo personalInfo.fullName contactInfo academicInfo rollNo',
        populate: { path: 'academicInfo.courseId', select: 'name' }
      });

    res.json(populatedDue);
  } catch (error) {
    console.error('Pay fee due error:', error);
    res.status(500).json({ message: 'Server error while processing fee payment', error: error.message });
  }
});

// 7. PUT /api/monthly-fees/dues/:id/hide & unhide
router.put('/dues/:id/hide', authenticate, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { reason } = req.body;
    const due = await MonthlyFeeDue.findByIdAndUpdate(
      req.params.id,
      {
        visibilityStatus: 'hidden',
        hiddenAt: new Date(),
        hiddenBy: req.user._id,
        hiddenReason: reason || 'Admin hidden'
      },
      { new: true }
    );
    res.json(due);
  } catch (error) {
    res.status(500).json({ message: 'Error hiding due', error: error.message });
  }
});

router.put('/dues/:id/unhide', authenticate, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const due = await MonthlyFeeDue.findByIdAndUpdate(
      req.params.id,
      {
        visibilityStatus: 'visible',
        $unset: { hiddenAt: 1, hiddenBy: 1, hiddenReason: 1 }
      },
      { new: true }
    );
    res.json(due);
  } catch (error) {
    res.status(500).json({ message: 'Error unhiding due', error: error.message });
  }
});

// 8. GET /api/monthly-fees/stats (Dashboard overview reports)
router.get('/stats', authenticate, addCollegeFilter, async (req, res) => {
  try {
    const query = buildCollegeQuery(req, { visibilityStatus: { $ne: 'hidden' } });
    const dues = await MonthlyFeeDue.find(query).populate('studentId', 'personalInfo.fullName srNo rollNo');

    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();

    let thisMonthBilled = 0;
    let thisMonthCollected = 0;
    const pendingStudents = [];

    dues.forEach(d => {
      totalBilled += d.totalAmount || 0;
      totalCollected += d.paidAmount || 0;
      totalPending += d.remainingAmount || 0;

      if (d.status === 'paid') paidCount++;
      else {
        unpaidCount++;
        if (d.remainingAmount > 0 && d.studentId) {
          pendingStudents.push({
            dueId: d._id,
            dueNo: d.dueNo,
            month: d.month,
            year: d.year,
            studentName: d.studentId.personalInfo?.fullName,
            rollNo: d.studentId.rollNo || d.studentId.srNo,
            remainingAmount: d.remainingAmount,
            dueDate: d.dueDate,
            status: d.status
          });
        }
      }

      if (d.month === currentMonth && d.year === currentYear) {
        thisMonthBilled += d.totalAmount || 0;
        thisMonthCollected += d.paidAmount || 0;
      }
    });

    res.json({
      totalBilled,
      totalCollected,
      totalPending,
      paidCount,
      unpaidCount,
      thisMonthBilled,
      thisMonthCollected,
      pendingStudents: pendingStudents.slice(0, 50) // top 50 pending
    });
  } catch (error) {
    console.error('Get monthly fee stats error:', error);
    res.status(500).json({ message: 'Server error fetching stats', error: error.message });
  }
});

// 9. GET /api/monthly-fees/logs
router.get('/logs', authenticate, addCollegeFilter, async (req, res) => {
  try {
    const query = buildCollegeQuery(req);
    const logs = await FeeAutoGenerationLog.find(query)
      .populate('adminId', 'profile.firstName profile.lastName email')
      .sort({ runDate: -1 })
      .limit(50);
    res.json(logs);
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ message: 'Server error fetching logs', error: error.message });
  }
});

module.exports = {
  router,
  runAutoFeeGeneration
};
