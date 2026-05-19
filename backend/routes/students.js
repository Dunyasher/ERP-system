const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Student = require('../models/Student');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const Counter = require('../models/Counter');
const College = require('../models/College');
const { Invoice } = require('../models/Fee');
let PaymentTransaction;
try {
  PaymentTransaction = require('../models/PaymentTransaction');
} catch (err) {
  console.warn('PaymentTransaction model not found, continuing without it');
  PaymentTransaction = null;
}
const { authenticate, authorize } = require('../middleware/auth');
const { addCollegeFilter, requireCollegeId, buildCollegeQuery } = require('../middleware/collegeFilter');
const { notifyStudentCreated, notifyStudentDeleted } = require('../utils/notifications');
const { getCurrentSerialNumber } = require('../utils/autoSerialNumber');

// @route   GET /api/students
// @desc    Get all students (filtered by college)
// @access  Private
router.get('/', authenticate, addCollegeFilter, async (req, res) => {
  try {
    const { instituteType, status, courseId, className, section, visibility } = req.query;
    const query = buildCollegeQuery(req);
    
    if (instituteType) query['academicInfo.instituteType'] = instituteType;
    if (status) query['academicInfo.status'] = status;
    if (courseId) query['academicInfo.courseId'] = courseId;
    if (className) query.className = className;
    if (section) query.section = section;

    if (visibility === 'hidden') {
      query.visibilityStatus = 'hidden';
    } else if (visibility === 'all') {
      // no filter
    } else {
      query.visibilityStatus = { $ne: 'hidden' };
    }
    
    const students = await Student.find(query)
      .populate('userId', 'email profile')
      .populate({
        path: 'academicInfo.courseId',
        select: 'name categoryId',
        populate: {
          path: 'categoryId',
          select: 'name'
        },
        strictPopulate: false // Don't throw error if courseId is invalid
      })
      .sort({ createdAt: -1 })
      .lean(); // Use lean() for better performance
    
    // Get last payment dates for all students efficiently
    let lastPaymentDates = {};
    if (PaymentTransaction && students.length > 0) {
      try {
        const studentIds = students.map(s => s._id);
        // Get the most recent payment date for each student
        const lastPayments = await PaymentTransaction.aggregate([
          { $match: { studentId: { $in: studentIds } } },
          { $sort: { paymentDate: -1 } },
          { $group: {
              _id: '$studentId',
              lastPaymentDate: { $first: '$paymentDate' }
            }
          }
        ]);
        
        // Create a map for quick lookup
        lastPaymentDates = {};
        lastPayments.forEach(payment => {
          lastPaymentDates[payment._id.toString()] = payment.lastPaymentDate;
        });
      } catch (error) {
        console.error('Error fetching last payment dates:', error);
        // Continue without last payment dates if there's an error
      }
    }
    
    // Add last payment date to each student
    const studentsWithLastPayment = students.map(student => ({
      ...student,
      lastPaymentDate: lastPaymentDates[student._id.toString()] || null
    }));
    
    // Ensure we always return an array
    res.json(Array.isArray(studentsWithLastPayment) ? studentsWithLastPayment : []);
  } catch (error) {
    console.error('❌ Get students error:', error);
    console.error('   Error name:', error.name);
    console.error('   Error message:', error.message);
    console.error('   Error stack:', error.stack);
    
    // Provide more detailed error information
    res.status(500).json({ 
      message: 'Server error while fetching students',
      error: process.env.NODE_ENV === 'development' ? error.message : 'An unexpected error occurred'
    });
  }
});

// @route   GET /api/students/next-serial
// @desc    Get next serial number for student admission
// @access  Private
// IMPORTANT: This route must be defined BEFORE /:id to avoid route conflicts
router.get('/next-serial', authenticate, async (req, res) => {
  try {
    // Get the next serial number using the Counter model
    const counter = await Counter.findOne({ prefix: 'STU' });
    
    let nextNumber = 1;
    if (counter) {
      nextNumber = counter.count + 1;
    } else {
      // If no counter exists, create one starting at 1
      await Counter.create({ prefix: 'STU', count: 0 });
    }
    
    // Format: STU-0001
    const nextSerial = `STU-${String(nextNumber).padStart(4, '0')}`;
    
    res.json({
      nextSerial: nextSerial,
      nextNumber: nextNumber,
      prefix: 'STU'
    });
  } catch (error) {
    console.error('Error fetching next serial:', error);
    // Return a fallback value
    res.json({
      nextSerial: 'STU-0001',
      nextNumber: 1,
      prefix: 'STU'
    });
  }
});

// @route   GET /api/students/:id/history
// @desc    Get student complete history including payment installments
// @access  Private
// IMPORTANT: This route must be defined BEFORE /:id to avoid route conflicts
router.get('/:id/history', authenticate, addCollegeFilter, async (req, res) => {
  try {
    console.log('=== ✅ HISTORY ROUTE HIT ===');
    console.log('Request params:', req.params);
    console.log('Request URL:', req.url);
    console.log('Request path:', req.path);
    console.log('Request method:', req.method);
    console.log('Request originalUrl:', req.originalUrl);
    console.log('History route hit for student ID:', req.params.id);
    console.log('Authenticated user:', req.user?.email || 'N/A');
    
    // Build query with college filter
    const query = buildCollegeQuery(req);
    
    // Try to find student by ObjectId first, then fallback to srNo
    let student = null;
    
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      // Try finding by ObjectId with college filter
      query._id = req.params.id;
      student = await Student.findOne(query)
        .populate('userId', 'email profile')
        .populate({
          path: 'academicInfo.courseId',
          select: 'name categoryId',
          populate: {
            path: 'categoryId',
            select: 'name'
          }
        })
        .populate('feeInfo.feeStructureId');
    }
    
    // If not found by ObjectId, try finding by serial number with college filter
    if (!student) {
      console.log('Student not found by ObjectId, trying to find by srNo:', req.params.id);
      const srNoQuery = buildCollegeQuery(req, { srNo: req.params.id });
      student = await Student.findOne(srNoQuery)
        .populate('userId', 'email profile')
        .populate({
          path: 'academicInfo.courseId',
          select: 'name categoryId',
          populate: {
            path: 'categoryId',
            select: 'name'
          }
        })
        .populate('feeInfo.feeStructureId');
    }
    
    // If still not found, try by admissionNo
    if (!student) {
      console.log('Student not found by srNo, trying to find by admissionNo:', req.params.id);
      student = await Student.findOne({ admissionNo: req.params.id })
        .populate('userId', 'email profile')
        .populate({
          path: 'academicInfo.courseId',
          select: 'name categoryId',
          populate: {
            path: 'categoryId',
            select: 'name'
          }
        })
        .populate('feeInfo.feeStructureId');
    }
    
    if (!student) {
      console.error('❌ Student not found with ID, SR No, or Admission No:', req.params.id);
      console.error('   Attempted searches:');
      console.error('   - ObjectId:', mongoose.Types.ObjectId.isValid(req.params.id) ? 'Valid format' : 'Invalid format');
      console.error('   - Serial Number:', req.params.id);
      console.error('   - Admission Number:', req.params.id);
      
      // Try one more time with a case-insensitive search
      try {
        student = await Student.findOne({ 
          $or: [
            { srNo: { $regex: new RegExp(`^${req.params.id}$`, 'i') } },
            { admissionNo: { $regex: new RegExp(`^${req.params.id}$`, 'i') } }
          ]
        })
        .populate('userId', 'email profile')
        .populate({
          path: 'academicInfo.courseId',
          select: 'name categoryId',
          populate: {
            path: 'categoryId',
            select: 'name'
          }
        })
        .populate('feeInfo.feeStructureId');
        
        if (student) {
          console.log('✅ Student found with case-insensitive search:', student.srNo || student._id);
        }
      } catch (caseError) {
        console.error('Error in case-insensitive search:', caseError);
      }
      
      if (!student) {
        return res.status(404).json({ 
          message: 'Student not found. Please check if the student exists.',
          student: null,
          paymentHistory: [],
          paymentInstallments: [],
          monthlyBreakdown: [],
          summary: {
            totalFee: 0,
            totalPaid: 0,
            pendingFee: 0,
            totalInvoices: 0,
            totalTransactions: 0,
            paidInvoices: 0,
            partialInvoices: 0,
            pendingInvoices: 0
          }
        });
      }
    }
    
    console.log('✅ Student found:', student.srNo || student._id, '| Name:', student.personalInfo?.fullName || 'N/A');

    // Get all invoices for this student (use student._id, not req.params.id) with college filter
    let invoices = [];
    try {
      const invoiceQuery = { studentId: student._id };
      if (req.collegeId) {
        invoiceQuery.collegeId = req.collegeId;
      }
      invoices = await Invoice.find(invoiceQuery)
        .populate('feeStructureId')
        .sort({ createdAt: -1 });
    } catch (invoiceError) {
      console.error('Error fetching invoices:', invoiceError);
      invoices = [];
    }

    // Get all payment transactions for this student (individual installments)
    let paymentTransactions = [];
    if (PaymentTransaction) {
      try {
        paymentTransactions = await PaymentTransaction.find({ studentId: student._id })
          .populate('invoiceId', 'invoiceNo')
          .sort({ paymentDate: -1, createdAt: -1 });
      } catch (txnError) {
        console.error('Error fetching payment transactions:', txnError);
        // Continue without transactions if there's an error
        paymentTransactions = [];
      }
    }

    // Calculate payment summary - Remaining = Total Fee - Paid Fee (always compute)
    const totalFee = student.feeInfo?.totalFee || 0;
    const admissionFee = student.feeInfo?.admissionFee || 0;
    const totalPayable = totalFee + admissionFee; // Full amount (totalFee may be regular only per schema)
    const totalPaid = student.feeInfo?.paidFee || 0;
    const pendingFee = Math.max(0, totalPayable - totalPaid);

    // Prepare payment history from invoices with transaction details
    const paymentHistory = (invoices || []).map(invoice => {
      // Get all transactions for this invoice
      const invoiceTransactions = (paymentTransactions || []).filter(
        txn => {
          const txnInvoiceId = txn.invoiceId?._id?.toString() || txn.invoiceId?.toString();
          return txnInvoiceId === invoice._id.toString();
        }
      );

      return {
        invoiceNo: invoice.invoiceNo || 'N/A',
        invoiceDate: invoice.invoiceDate || invoice.createdAt,
        totalAmount: invoice.totalAmount || 0,
        paidAmount: invoice.paidAmount || 0,
        pendingAmount: invoice.pendingAmount || (invoice.totalAmount || 0) - (invoice.paidAmount || 0),
        status: invoice.status || 'pending',
        collectedByName: invoice.collectedByName || student.academicInfo?.admittedByName || 'N/A',
        items: invoice.items || [],
        discount: invoice.discount || 0,
        notes: invoice.notes || '',
        paymentMethod: invoice.paymentMethod || 'N/A',
        paymentDate: invoice.paymentDate || invoice.invoiceDate || invoice.createdAt,
        feeStructureId: invoice.feeStructureId,
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt,
        transactions: invoiceTransactions.map(txn => ({
          transactionNo: txn.transactionNo || 'N/A',
          amount: txn.amount || 0,
          paymentMethod: txn.paymentMethod || 'N/A',
          paymentDate: txn.paymentDate || txn.createdAt,
          collectedByName: txn.collectedByName || 'N/A',
          notes: txn.notes || '',
          receiptNo: txn.receiptNo || '',
          createdAt: txn.createdAt
        }))
      };
    });

    // Prepare all payment installments (flattened from transactions)
    const allPaymentInstallments = (paymentTransactions || []).map(txn => ({
      transactionNo: txn.transactionNo || 'N/A',
      invoiceNo: txn.invoiceId?.invoiceNo || txn.invoiceId || 'N/A',
      amount: txn.amount || 0,
      paymentMethod: txn.paymentMethod || 'N/A',
      paymentDate: txn.paymentDate || txn.createdAt,
      collectedByName: txn.collectedByName || 'N/A',
      notes: txn.notes || '',
      receiptNo: txn.receiptNo || '',
      createdAt: txn.createdAt
    }));

    // Group payments by month
    const monthlyPayments = {};
    allPaymentInstallments.forEach(txn => {
      const paymentDate = txn.paymentDate ? new Date(txn.paymentDate) : new Date(txn.createdAt);
      const monthKey = `${paymentDate.getFullYear()}-${String(paymentDate.getMonth() + 1).padStart(2, '0')}`;
      const monthName = paymentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
      
      if (!monthlyPayments[monthKey]) {
        monthlyPayments[monthKey] = {
          month: monthName,
          monthKey: monthKey,
          year: paymentDate.getFullYear(),
          monthNumber: paymentDate.getMonth() + 1,
          totalAmount: 0,
          transactions: []
        };
      }
      
      monthlyPayments[monthKey].totalAmount += txn.amount || 0;
      monthlyPayments[monthKey].transactions.push(txn);
    });

    // Convert to array and sort by date (newest first)
    const monthlyBreakdown = Object.values(monthlyPayments).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.monthNumber - a.monthNumber;
    });

    const responseData = {
      student,
      paymentHistory,
      paymentInstallments: allPaymentInstallments,
      monthlyBreakdown: monthlyBreakdown,
      summary: {
        totalFee: totalPayable, // Full amount (totalFee + admissionFee) for correct Remaining = Total - Paid
        totalPaid,
        pendingFee,
        totalInvoices: (invoices || []).length,
        totalTransactions: (paymentTransactions || []).length,
        paidInvoices: (invoices || []).filter(inv => inv.status === 'paid').length,
        partialInvoices: (invoices || []).filter(inv => inv.status === 'partial').length,
        pendingInvoices: (invoices || []).filter(inv => inv.status === 'pending').length
      }
    };
    
    console.log('=== ✅ SENDING SUCCESSFUL RESPONSE ===');
    console.log('Student:', student?.srNo || student?._id);
    console.log('Student Name:', student?.personalInfo?.fullName || 'N/A');
    console.log('Invoices:', paymentHistory.length);
    console.log('Transactions:', allPaymentInstallments.length);
    console.log('Monthly Breakdown:', monthlyBreakdown.length, 'months');
    console.log('Total Fee:', totalFee, '| Paid:', totalPaid, '| Pending:', pendingFee);
    
    res.json(responseData);
  } catch (error) {
    console.error('❌ Get student history error:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Request params:', req.params);
    console.error('Request ID:', req.params.id);
    
    // Try to return at least the student if we can find it, even if other data fails
    try {
      let fallbackStudent = null;
      if (mongoose.Types.ObjectId.isValid(req.params.id)) {
        fallbackStudent = await Student.findById(req.params.id)
          .populate('userId', 'email profile')
          .populate({
            path: 'academicInfo.courseId',
            select: 'name categoryId',
            populate: {
              path: 'categoryId',
              select: 'name'
            }
          })
          .populate('feeInfo.feeStructureId');
      }
      
      if (!fallbackStudent) {
        fallbackStudent = await Student.findOne({ srNo: req.params.id })
          .populate('userId', 'email profile')
          .populate({
            path: 'academicInfo.courseId',
            select: 'name categoryId',
            populate: {
              path: 'categoryId',
              select: 'name'
            }
          })
          .populate('feeInfo.feeStructureId');
      }
      
      if (fallbackStudent) {
        console.log('⚠️ Returning fallback student data due to error');
        const fallbackTotalFee = fallbackStudent.feeInfo?.totalFee || 0;
        const fallbackAdmissionFee = fallbackStudent.feeInfo?.admissionFee || 0;
        const fallbackTotalPayable = fallbackTotalFee + fallbackAdmissionFee;
        const fallbackTotalPaid = fallbackStudent.feeInfo?.paidFee || 0;
        const fallbackPendingFee = Math.max(0, fallbackTotalPayable - fallbackTotalPaid);
        
        return res.json({
          student: fallbackStudent,
          paymentHistory: [],
          paymentInstallments: [],
          monthlyBreakdown: [],
          summary: {
            totalFee: fallbackTotalPayable,
            totalPaid: fallbackTotalPaid,
            pendingFee: fallbackPendingFee,
            totalInvoices: 0,
            totalTransactions: 0,
            paidInvoices: 0,
            partialInvoices: 0,
            pendingInvoices: 0
          },
          error: error.message,
          warning: 'Some data could not be loaded, but student information is available'
        });
      }
    } catch (fallbackError) {
      console.error('Fallback student fetch also failed:', fallbackError);
    }
    
    res.status(500).json({ 
      message: 'Server error while fetching student history', 
      error: error.message,
      student: null,
      paymentHistory: [],
      paymentInstallments: [],
      monthlyBreakdown: [],
      summary: {
        totalFee: 0,
        totalPaid: 0,
        pendingFee: 0,
        totalInvoices: 0,
        totalTransactions: 0,
        paidInvoices: 0,
        partialInvoices: 0,
        pendingInvoices: 0
      }
    });
  }
});

// @route   GET /api/students/:id
// @desc    Get single student
// @access  Private
router.get('/:id', authenticate, addCollegeFilter, async (req, res) => {
  try {
    console.log('🔍 Fetching student:', req.params.id);
    console.log('   User collegeId:', req.collegeId || 'null');
    console.log('   User role:', req.user?.role);
    
    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    // Build query - try to find student by ID first, then check college access
    let query = { _id: req.params.id };
    
    // Fetch student with all fields, using lean() to get plain object
    const student = await Student.findOne(query)
      .populate('userId', 'email profile')
      .populate('academicInfo.courseId', 'name categoryId')
      .populate('feeInfo.feeStructureId')
      .lean(); // Use lean() to get plain JavaScript object
    
    if (!student) {
      console.log('❌ Student not found with ID:', req.params.id);
      return res.status(404).json({ message: 'Student not found' });
    }
    
    console.log('✅ Student found in database');
    console.log('   Student ID:', student._id);
    console.log('   Student collegeId:', student.collegeId || 'null');
    console.log('   All document keys:', Object.keys(student));
    
    // Check what's actually in the database
    console.log('   Data structure check:', {
      hasPersonalInfo: !!student.personalInfo,
      hasContactInfo: !!student.contactInfo,
      hasParentInfo: !!student.parentInfo,
      hasAcademicInfo: !!student.academicInfo,
      hasFeeInfo: !!student.feeInfo,
      personalInfoType: typeof student.personalInfo,
      contactInfoType: typeof student.contactInfo,
      personalInfoKeys: student.personalInfo ? Object.keys(student.personalInfo) : 'N/A',
      contactInfoKeys: student.contactInfo ? Object.keys(student.contactInfo) : 'N/A',
      parentInfoKeys: student.parentInfo ? Object.keys(student.parentInfo) : 'N/A',
      academicInfoKeys: student.academicInfo ? Object.keys(student.academicInfo) : 'N/A',
      feeInfoKeys: student.feeInfo ? Object.keys(student.feeInfo) : 'N/A'
    });
    
    // Log actual values
    if (student.personalInfo) {
      console.log('   personalInfo values:', student.personalInfo);
    } else {
      console.log('   ⚠️ personalInfo is NULL or UNDEFINED in database!');
    }
    if (student.contactInfo) {
      console.log('   contactInfo values:', student.contactInfo);
    } else {
      console.log('   ⚠️ contactInfo is NULL or UNDEFINED in database!');
    }
    
    // Check college access
    // Priority: super_admin > admin/accountant > teacher > other roles
    const userRole = req.user?.role;
    const userCollegeId = req.collegeId;
    
    // Super admin, admin, and accountant can access ALL students (backward compatibility)
    if (userRole === 'super_admin' || userRole === 'admin' || userRole === 'accountant') {
      console.log(`✅ ${userRole} access - Allowing access to all students (no college restriction)`);
      // Allow access - no restriction for these roles
    } else if (userRole === 'teacher') {
      // Teachers can access students in their courses, regardless of collegeId
      // This will be checked at the course level, so allow access here
      console.log('✅ Teacher access - Allowing access (course-level checks apply)');
      // Allow access - course-level filtering happens elsewhere
    } else if (userCollegeId) {
      // User has collegeId - check if student matches
      if (student.collegeId && student.collegeId.toString() !== userCollegeId.toString()) {
        console.log('❌ College mismatch - Access denied');
        console.log('   User collegeId:', userCollegeId);
        console.log('   Student collegeId:', student.collegeId);
        return res.status(403).json({ message: 'Access denied' });
      }
      // Allow access if student has no collegeId (backward compatibility) or matches
      console.log('✅ College match or student has no collegeId - Allowing access');
    } else {
      // For other roles without collegeId, only allow access to students without collegeId
      if (student.collegeId) {
        console.log('❌ User has no collegeId but student has collegeId - Access denied');
        console.log('   User role:', userRole);
        console.log('   Student collegeId:', student.collegeId);
        return res.status(403).json({ message: 'Access denied' });
      }
      console.log('✅ Both user and student have no collegeId - Allowing access');
    }
    
    // Convert to plain object to ensure all fields are included
    const studentObj = student.toObject ? student.toObject() : student;
    
    // Log the complete student data being returned
    console.log('✅ Access granted, returning student data');
    console.log('📤 Student data structure:', {
      _id: studentObj._id,
      srNo: studentObj.srNo,
      hasPersonalInfo: !!studentObj.personalInfo,
      hasContactInfo: !!studentObj.contactInfo,
      hasParentInfo: !!studentObj.parentInfo,
      hasAcademicInfo: !!studentObj.academicInfo,
      hasFeeInfo: !!studentObj.feeInfo,
      personalInfo: studentObj.personalInfo || 'MISSING',
      contactInfo: studentObj.contactInfo || 'MISSING',
      parentInfo: studentObj.parentInfo || 'MISSING',
      academicInfo: studentObj.academicInfo || 'MISSING',
      feeInfo: studentObj.feeInfo || 'MISSING'
    });
    
    // Log raw student keys to see what's actually in the document
    console.log('🔍 Student document keys:', Object.keys(studentObj));
    console.log('🔍 Student document type:', typeof studentObj);
    console.log('🔍 Is Mongoose document:', student.toObject ? 'Yes' : 'No');
    
    // Ensure all nested objects exist (create empty objects if missing)
    // This handles cases where student was created but nested objects weren't saved
    if (!studentObj.personalInfo) {
      console.warn('⚠️ personalInfo is missing in database, creating from user profile');
      studentObj.personalInfo = {
        fullName: studentObj.userId?.profile?.firstName && studentObj.userId?.profile?.lastName
          ? `${studentObj.userId.profile.firstName} ${studentObj.userId.profile.lastName}`.trim()
          : studentObj.userId?.email?.split('@')[0] || 'N/A',
        dateOfBirth: studentObj.userId?.profile?.dateOfBirth || null,
        gender: studentObj.userId?.profile?.gender || 'N/A'
      };
    }
    if (!studentObj.contactInfo) {
      console.warn('⚠️ contactInfo is missing in database, creating from user profile');
      studentObj.contactInfo = {
        phone: studentObj.userId?.profile?.phone || '',
        email: studentObj.userId?.email || '',
        address: {
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: 'Pakistan'
        }
      };
    }
    if (!studentObj.parentInfo) {
      console.warn('⚠️ parentInfo is missing in database, creating empty object');
      studentObj.parentInfo = {
        fatherName: '',
        fatherPhone: '',
        motherName: '',
        motherPhone: '',
        guardianName: '',
        guardianPhone: ''
      };
    }
    if (!studentObj.academicInfo) {
      console.warn('⚠️ academicInfo is missing in database, creating empty object');
      studentObj.academicInfo = {
        instituteType: 'college',
        courseId: null,
        session: new Date().getFullYear().toString(),
        status: 'active'
      };
    }
    if (!studentObj.feeInfo) {
      console.warn('⚠️ feeInfo is missing in database, creating empty object');
      studentObj.feeInfo = {
        admissionFee: 0,
        totalFee: 0,
        paidFee: 0,
        pendingFee: 0,
        remainingFee: 0
      };
    }
    
    // Final verification log
    console.log('✅ Final student object structure:', {
      hasPersonalInfo: !!studentObj.personalInfo && Object.keys(studentObj.personalInfo).length > 0,
      hasContactInfo: !!studentObj.contactInfo && Object.keys(studentObj.contactInfo).length > 0,
      hasParentInfo: !!studentObj.parentInfo && Object.keys(studentObj.parentInfo).length > 0,
      hasAcademicInfo: !!studentObj.academicInfo && Object.keys(studentObj.academicInfo).length > 0,
      hasFeeInfo: !!studentObj.feeInfo && Object.keys(studentObj.feeInfo).length > 0,
      fullName: studentObj.personalInfo?.fullName || 'STILL MISSING',
      phone: studentObj.contactInfo?.phone || 'STILL MISSING'
    });
    
    res.json(studentObj);
  } catch (error) {
    console.error('Get student error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/students
// @desc    Create new student
// @access  Private (Admin, Accountant)
router.post('/', authenticate, authorize('admin', 'super_admin', 'accountant'), async (req, res) => {
  // Add timeout to prevent hanging requests
  const timeout = setTimeout(() => {
    if (!res.headersSent) {
      res.status(504).json({ message: 'Request timeout - operation took too long' });
    }
  }, 25000); // 25 second timeout

  try {
    // Validate request body exists
    if (!req.body) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Request body is required' });
    }

    const { email, password, personalInfo, contactInfo, parentInfo, academicInfo, feeInfo, classId, admittedBy } = req.body;
    
    // Validate required fields
    if (!email) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Email is required' });
    }
    
    if (!personalInfo || !personalInfo.fullName) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Student full name is required' });
    }
    
    if (!personalInfo.dateOfBirth) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Date of birth is required' });
    }
    
    if (!personalInfo.gender) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Gender is required' });
    }
    
    if (!academicInfo || !academicInfo.instituteType) {
      clearTimeout(timeout);
      return res.status(400).json({ message: 'Institute type is required' });
    }
    
    // Handle classId -> courseId conversion (if classId is provided)
    if (classId && academicInfo) {
      // If classId is provided but not a valid ObjectId, ignore it
      if (mongoose.Types.ObjectId.isValid(classId)) {
        academicInfo.courseId = classId;
      } else if (classId !== 'dit' && classId !== '') {
        // Only warn if it's not empty or 'dit'
        console.warn(`Invalid classId provided: ${classId}, ignoring...`);
      }
    }
    
    // Validate and clean courseId if provided
    if (academicInfo.courseId) {
      // If courseId is empty string, set to undefined
      if (academicInfo.courseId === '' || academicInfo.courseId === null) {
        academicInfo.courseId = undefined;
      } else if (!mongoose.Types.ObjectId.isValid(academicInfo.courseId)) {
        clearTimeout(timeout);
        return res.status(400).json({ message: 'Invalid course ID format' });
      }
    }
    
    // Ensure dateOfBirth is a Date object before creating user
    let dateOfBirthDate;
    if (personalInfo.dateOfBirth) {
      if (typeof personalInfo.dateOfBirth === 'string') {
        dateOfBirthDate = new Date(personalInfo.dateOfBirth);
      } else {
        dateOfBirthDate = personalInfo.dateOfBirth;
      }
    }
    
    // Get collegeId from authenticated user
    // IMPORTANT: collegeId is required by Student schema, so we must ensure it's always set
    let collegeId = req.collegeId || req.body.collegeId || null;
    
    // If no collegeId is provided, try to get or create a default college
    // This ensures backward compatibility while maintaining data integrity
    if (!collegeId) {
      try {
        // Try to find any active college
        let defaultCollege = await College.findOne({ isActive: true }).sort({ createdAt: 1 });
        
        // If no college exists, create a default one for backward compatibility
        if (!defaultCollege) {
          console.log('⚠️ No college found, creating default college for backward compatibility');
          defaultCollege = await College.create({
            name: 'Default College',
            email: 'default@college.local',
            password: 'default123',
            instituteType: 'college',
            contactInfo: {
              phone: '0000000000',
              address: {
                country: 'Pakistan'
              }
            },
            isActive: true
          });
          console.log('✅ Default college created:', defaultCollege._id);
        }
        
        collegeId = defaultCollege._id;
        console.log('✅ Using collegeId:', collegeId);
      } catch (collegeError) {
        console.error('❌ Error getting/creating default college:', collegeError);
        clearTimeout(timeout);
        return res.status(500).json({ 
          message: 'Unable to determine college. Please contact administrator.',
          error: 'College assignment failed'
        });
      }
    }
    
    // Check if email already exists in this college
    const emailQuery = { 
      email: email.toLowerCase().trim(),
      collegeId: collegeId
    };
    
    const existingUser = await User.findOne(emailQuery);
    if (existingUser) {
      clearTimeout(timeout);
      return res.status(400).json({ 
        message: 'User with this email already exists in this college',
        email: email,
        suggestion: 'Please use a different email address or check if this student already exists in the system'
      });
    }
    
    // Create user account
    let user;
    try {
      user = await User.create({
        email: email.toLowerCase().trim(),
        password: password || 'password123', // Default password, should be changed
        role: 'student',
        collegeId: collegeId,
        profile: {
          firstName: personalInfo.fullName.split(' ')[0] || personalInfo.fullName,
          lastName: personalInfo.fullName.split(' ').slice(1).join(' ') || '',
          phone: contactInfo?.phone || '',
          dateOfBirth: dateOfBirthDate,
          gender: personalInfo.gender
        }
      });
    } catch (userError) {
      console.error('Error creating user:', userError);
      if (userError.code === 11000) {
        clearTimeout(timeout);
        return res.status(400).json({ 
          message: 'User with this email already exists',
          email: email,
          suggestion: 'Please use a different email address'
        });
      }
      throw userError; // Re-throw to be caught by outer catch
    }
    
    // Prepare student data - ensure all required fields are present and clean
    // collegeId is now guaranteed to be set
    const finalCollegeId = collegeId;
    
    const studentData = {
      userId: user._id,
      collegeId: finalCollegeId, // Now guaranteed to be set
      personalInfo: {
        fullName: personalInfo.fullName.trim(),
        dateOfBirth: dateOfBirthDate,
        gender: personalInfo.gender
      }
    };
    
    // Add optional personal info fields only if they have values
    if (personalInfo.photo && personalInfo.photo.trim()) {
      studentData.personalInfo.photo = personalInfo.photo.trim();
    }
    if (personalInfo.bloodGroup && personalInfo.bloodGroup.trim()) {
      studentData.personalInfo.bloodGroup = personalInfo.bloodGroup.trim();
    }
    if (personalInfo.nationality && personalInfo.nationality.trim()) {
      studentData.personalInfo.nationality = personalInfo.nationality.trim();
    }
    
    // Contact info - ensure all fields are saved properly (always save, even if empty)
    studentData.contactInfo = {
      phone: contactInfo?.phone ? contactInfo.phone.trim() : '',
      email: contactInfo?.email ? contactInfo.email.trim() : email.toLowerCase().trim(),
      address: {
        street: contactInfo?.address?.street ? contactInfo.address.street.trim() : '',
        city: contactInfo?.address?.city ? contactInfo.address.city.trim() : '',
        state: contactInfo?.address?.state ? contactInfo.address.state.trim() : '',
        zipCode: contactInfo?.address?.zipCode ? contactInfo.address.zipCode.trim() : '',
        country: contactInfo?.address?.country ? contactInfo.address.country.trim() : 'Pakistan'
      }
    };
    
    // Parent info - ensure all fields are saved (even if empty)
    studentData.parentInfo = {
      fatherName: parentInfo?.fatherName ? parentInfo.fatherName.trim() : '',
      fatherPhone: parentInfo?.fatherPhone ? parentInfo.fatherPhone.trim() : '',
      motherName: parentInfo?.motherName ? parentInfo.motherName.trim() : '',
      motherPhone: parentInfo?.motherPhone ? parentInfo.motherPhone.trim() : '',
      guardianName: parentInfo?.guardianName ? parentInfo.guardianName.trim() : '',
      guardianPhone: parentInfo?.guardianPhone ? parentInfo.guardianPhone.trim() : ''
    };
    
    // Academic info
    studentData.academicInfo = {
      instituteType: academicInfo.instituteType,
      admissionDate: academicInfo.admissionDate ? new Date(academicInfo.admissionDate) : new Date(),
      status: academicInfo.status || 'active'
    };
    
    // Only add courseId if it's a valid ObjectId
    if (academicInfo.courseId && 
        academicInfo.courseId !== '' && 
        mongoose.Types.ObjectId.isValid(academicInfo.courseId)) {
      studentData.academicInfo.courseId = academicInfo.courseId;
    }
    
    // Only add session if it has a value
    if (academicInfo.session && academicInfo.session.trim()) {
      studentData.academicInfo.session = academicInfo.session.trim();
    }
    
    // Track who admitted the student (teacher or accountant)
    // Use admittedBy from request, or default to current user
    const admittedById = admittedBy || (req.user && req.user.id ? req.user.id : null);
    if (admittedById && mongoose.Types.ObjectId.isValid(admittedById)) {
      studentData.academicInfo.admittedBy = admittedById;
      // Fetch and store the name for quick reference
      try {
        const admittedByUser = await User.findById(admittedById);
        if (admittedByUser) {
          // If it's a teacher, get name from Teacher model
          const teacher = await Teacher.findOne({ userId: admittedById });
          if (teacher && teacher.personalInfo?.fullName) {
            studentData.academicInfo.admittedByName = teacher.personalInfo.fullName;
          } else {
            // Build name from user profile
            const firstName = admittedByUser.profile?.firstName || '';
            const lastName = admittedByUser.profile?.lastName || '';
            const fullName = (firstName + ' ' + lastName).trim();
            studentData.academicInfo.admittedByName = fullName || admittedByUser.email || 'Unknown';
          }
        } else {
          studentData.academicInfo.admittedByName = 'Unknown';
        }
      } catch (nameError) {
        console.error('Error fetching admitted by name:', nameError);
        studentData.academicInfo.admittedByName = 'Unknown';
      }
    }
    
    // Fee info - save all fee fields properly
    const admissionFee = feeInfo?.admissionFee ? parseFloat(feeInfo.admissionFee) : 0;
    const totalFee = feeInfo?.totalFee ? parseFloat(feeInfo.totalFee) : 0;
    const paidFee = feeInfo?.paidFee ? parseFloat(feeInfo.paidFee) : 0;
    const pendingFee = feeInfo?.pendingFee ? parseFloat(feeInfo.pendingFee) : (totalFee - paidFee);
    const remainingFee = feeInfo?.remainingFee ? parseFloat(feeInfo.remainingFee) : (totalFee - paidFee);
    
    studentData.feeInfo = {
      admissionFee: admissionFee,
      totalFee: totalFee,
      paidFee: paidFee,
      pendingFee: pendingFee >= 0 ? pendingFee : 0,
      remainingFee: remainingFee >= 0 ? remainingFee : 0
    };
    
    // Only add feeStructureId if it's a valid ObjectId
    if (feeInfo?.feeStructureId && 
        feeInfo.feeStructureId !== '' && 
        mongoose.Types.ObjectId.isValid(feeInfo.feeStructureId)) {
      studentData.feeInfo.feeStructureId = feeInfo.feeStructureId;
    }
    
    // Log the complete student data being saved
    console.log('💾 Saving student data:', {
      personalInfo: studentData.personalInfo,
      contactInfo: studentData.contactInfo,
      parentInfo: studentData.parentInfo,
      academicInfo: studentData.academicInfo,
      feeInfo: studentData.feeInfo
    });
    
    // Create student record
    let student;
    try {
      console.log('💾 Creating student with data:', JSON.stringify(studentData, null, 2));
      console.log('🔍 Verifying collegeId before save:', finalCollegeId);
      
      // Validate that all required nested objects are present
      if (!studentData.personalInfo || !studentData.contactInfo || !studentData.academicInfo) {
        throw new Error('Missing required nested objects in student data');
      }
      
      student = await Student.create(studentData);
      console.log('✅ Student created with ID:', student._id);
      
      // Immediately verify what was actually saved
      const savedStudent = await Student.findById(student._id).lean();
      console.log('🔍 Verification - What was actually saved:', {
        _id: savedStudent._id,
        collegeId: savedStudent.collegeId,
        hasPersonalInfo: !!savedStudent.personalInfo,
        hasContactInfo: !!savedStudent.contactInfo,
        hasParentInfo: !!savedStudent.parentInfo,
        hasAcademicInfo: !!savedStudent.academicInfo,
        hasFeeInfo: !!savedStudent.feeInfo,
        personalInfoKeys: savedStudent.personalInfo ? Object.keys(savedStudent.personalInfo) : [],
        contactInfoKeys: savedStudent.contactInfo ? Object.keys(savedStudent.contactInfo) : [],
        parentInfoKeys: savedStudent.parentInfo ? Object.keys(savedStudent.parentInfo) : [],
        academicInfoKeys: savedStudent.academicInfo ? Object.keys(savedStudent.academicInfo) : [],
        feeInfoKeys: savedStudent.feeInfo ? Object.keys(savedStudent.feeInfo) : []
      });
      
      // Verify critical data was saved
      const verificationChecks = {
        collegeId: !!savedStudent.collegeId,
        personalInfo: !!savedStudent.personalInfo && !!savedStudent.personalInfo.fullName,
        contactInfo: !!savedStudent.contactInfo && !!savedStudent.contactInfo.phone,
        academicInfo: !!savedStudent.academicInfo && !!savedStudent.academicInfo.instituteType,
        feeInfo: !!savedStudent.feeInfo
      };
      
      const failedChecks = Object.entries(verificationChecks)
        .filter(([_, passed]) => !passed)
        .map(([field, _]) => field);
      
      if (failedChecks.length > 0) {
        console.error('❌ CRITICAL: Some required data was not saved:', failedChecks);
        console.error('   Attempting to fix by updating student record...');
        
        // Try to update the student with the missing data
        try {
          const updateData = {};
          if (!savedStudent.personalInfo) updateData.personalInfo = studentData.personalInfo;
          if (!savedStudent.contactInfo) updateData.contactInfo = studentData.contactInfo;
          if (!savedStudent.parentInfo) updateData.parentInfo = studentData.parentInfo;
          if (!savedStudent.academicInfo) updateData.academicInfo = studentData.academicInfo;
          if (!savedStudent.feeInfo) updateData.feeInfo = studentData.feeInfo;
          
          if (Object.keys(updateData).length > 0) {
            await Student.findByIdAndUpdate(student._id, updateData, { 
              runValidators: true,
              new: true 
            });
            console.log('✅ Successfully fixed missing data');
          }
        } catch (fixError) {
          console.error('❌ Failed to fix missing data:', fixError);
          // Don't throw - student was created, just log the issue
        }
      } else {
        console.log('✅ All verification checks passed - data saved correctly');
      }
    } catch (studentError) {
      console.error('❌ Error creating student:', studentError);
      console.error('   Error name:', studentError.name);
      console.error('   Error message:', studentError.message);
      console.error('   Error stack:', studentError.stack);
      
      // If student creation fails, try to delete the user we just created
      try {
        await User.findByIdAndDelete(user._id);
        console.log('✅ Cleaned up user after student creation failure');
      } catch (deleteError) {
        console.error('❌ Error deleting user after student creation failure:', deleteError);
      }
      
      // Provide more specific error messages
      if (studentError.name === 'ValidationError') {
        const validationErrors = Object.values(studentError.errors || {}).map(err => err.message);
        clearTimeout(timeout);
        return res.status(400).json({ 
          message: 'Student validation failed',
          errors: validationErrors,
          details: studentError.message
        });
      }
      
      throw studentError; // Re-throw to be caught by outer catch
    }
    
    // Calculate pending fee
    try {
      if (student.feeInfo) {
        student.calculatePendingFee();
        await student.save();
      }
    } catch (calcError) {
      console.error('Error calculating pending fee:', calcError);
      // Continue even if calculation fails
    }
    
    // Log successfully created student to verify all data was saved
    console.log('✅ Student created successfully:', {
      studentId: student._id,
      personalInfo: {
        fullName: student.personalInfo?.fullName,
        dateOfBirth: student.personalInfo?.dateOfBirth,
        gender: student.personalInfo?.gender
      },
      contactInfo: {
        email: student.contactInfo?.email || 'N/A',
        phone: student.contactInfo?.phone || 'N/A',
        address: student.contactInfo?.address || {}
      },
      parentInfo: {
        fatherName: student.parentInfo?.fatherName || 'N/A',
        fatherPhone: student.parentInfo?.fatherPhone || 'N/A'
      },
      academicInfo: {
        courseId: student.academicInfo?.courseId || 'N/A',
        instituteType: student.academicInfo?.instituteType,
        session: student.academicInfo?.session
      },
      feeInfo: {
        admissionFee: student.feeInfo?.admissionFee || 0,
        totalFee: student.feeInfo?.totalFee || 0,
        paidFee: student.feeInfo?.paidFee || 0,
        remainingFee: student.feeInfo?.remainingFee || 0
      }
    });
    
    // Populate student data with all fields
    let populatedStudent;
    try {
      populatedStudent = await Student.findById(student._id)
        .populate('userId', 'email profile')
        .populate({
          path: 'academicInfo.courseId',
          select: 'name categoryId',
          strictPopulate: false
        })
        .populate('feeInfo.feeStructureId');
    } catch (populateError) {
      console.error('Error populating student:', populateError);
      // Return student without population if populate fails
      populatedStudent = student;
    }
    
    // Verify all data was saved correctly
    console.log('🔍 Verifying saved data:', {
      hasPersonalInfo: !!populatedStudent.personalInfo,
      hasContactInfo: !!populatedStudent.contactInfo,
      hasParentInfo: !!populatedStudent.parentInfo,
      hasAcademicInfo: !!populatedStudent.academicInfo,
      hasFeeInfo: !!populatedStudent.feeInfo,
      fullName: populatedStudent.personalInfo?.fullName || 'MISSING',
      phone: populatedStudent.contactInfo?.phone || 'MISSING',
      fatherName: populatedStudent.parentInfo?.fatherName || 'MISSING',
      courseId: populatedStudent.academicInfo?.courseId || 'MISSING'
    });
    
    // Create notification for new student admission (non-blocking)
    // Don't let notification errors block the response
    try {
      await notifyStudentCreated(populatedStudent, req.user.id);
    } catch (notifErr) {
      console.error('Failed to create notification (non-critical):', notifErr.message);
      // Continue - notification failure shouldn't prevent student creation
    }
    
    // Log new entry
    console.log(`✅ New Student Admitted: ${populatedStudent.personalInfo?.fullName || 'N/A'} (${populatedStudent.srNo || 'N/A'}) - Email: ${email} - Created by: ${req.user?.email || 'System'}`);
    
    // Clear timeout on success
    clearTimeout(timeout);
    
    // Return response with proper structure (maintain backward compatibility)
    // Include all data in response for verification
    res.status(201).json({
      data: populatedStudent,
      student: populatedStudent, // Backward compatibility
      message: 'Student created successfully',
      savedFields: {
        personalInfo: !!populatedStudent.personalInfo,
        contactInfo: !!populatedStudent.contactInfo,
        parentInfo: !!populatedStudent.parentInfo,
        academicInfo: !!populatedStudent.academicInfo,
        feeInfo: !!populatedStudent.feeInfo
      }
    });
  } catch (error) {
    // Clear timeout on error
    clearTimeout(timeout);
    
    console.error('Create student error:', error);
    console.error('Error stack:', error.stack);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors,
        details: error.message 
      });
    }
    
    // Handle duplicate key error
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      return res.status(400).json({ 
        message: `A record with this ${field} already exists`,
        field: field
      });
    }
    
    // Handle MongoDB connection errors
    if (error.name === 'MongoServerError' || error.message?.includes('Mongo')) {
      return res.status(503).json({ 
        message: 'Database connection error. Please try again.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    
    // Generic error response
    res.status(500).json({ 
      message: 'Server error while creating student',
      error: process.env.NODE_ENV === 'development' ? error.message : 'An unexpected error occurred'
    });
  }
});

// @route   PUT /api/students/:id
// @desc    Update student
// @access  Private
router.put('/:id', authenticate, addCollegeFilter, async (req, res) => {
  try {
    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    // Build query with college filter
    const query = buildCollegeQuery(req, { _id: req.params.id });

    // Students can only update their own profile
    if (req.user.role === 'student') {
      query.userId = req.user.id;
      const student = await Student.findOne(query);
      if (!student) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }
    
    // Verify student belongs to user's college before updating
    const existingStudent = await Student.findById(req.params.id);
    if (!existingStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    if (req.collegeId && existingStudent.collegeId.toString() !== req.collegeId.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    // Handle classId -> courseId conversion
    if (req.body.classId) {
      if (mongoose.Types.ObjectId.isValid(req.body.classId)) {
        if (!req.body.academicInfo) req.body.academicInfo = {};
        req.body.academicInfo.courseId = req.body.classId;
      }
      delete req.body.classId;
    }
    
    // Ensure dateOfBirth is Date if provided
    if (req.body.personalInfo?.dateOfBirth && typeof req.body.personalInfo.dateOfBirth === 'string') {
      req.body.personalInfo.dateOfBirth = new Date(req.body.personalInfo.dateOfBirth);
    }
    
    // Validate courseId if provided
    if (req.body.academicInfo?.courseId && !mongoose.Types.ObjectId.isValid(req.body.academicInfo.courseId)) {
      return res.status(400).json({ message: 'Invalid course ID format' });
    }
    
    // Don't allow changing collegeId
    delete req.body.collegeId;
    
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('userId', 'email');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    student.calculatePendingFee();
    await student.save();
    
    res.json(student);
  } catch (error) {
    console.error('Update student error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors,
        details: error.message 
      });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/students/:id
// @desc    Delete student
// @access  Private (Admin)
router.delete('/:id', authenticate, authorize('admin', 'super_admin'), addCollegeFilter, async (req, res) => {
  try {
    // Validate ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const query = buildCollegeQuery(req, { _id: req.params.id });
    const student = await Student.findOne(query)
      .populate('userId', 'email')
      .populate('academicInfo.courseId', 'name');
    
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }
    
    const reason = req.body.reason || req.query.reason || '';
    const studentName = student.personalInfo?.fullName || 'N/A';
    const studentEmail = student.userId?.email || student.contactInfo?.email || 'N/A';
    const studentSrNo = student.srNo || 'N/A';
    
    // Soft delete - update status first
    student.academicInfo.status = 'inactive';
    await student.save();
    
    // Create CRITICAL notification after deletion (non-blocking)
    notifyStudentDeleted(student, req.user.id, reason).catch(err => {
      console.error('Failed to create deletion notification (non-critical):', err.message);
    });
    
    // Log deletion
    console.log(`⚠️ STUDENT DELETED: ${studentName} (${studentSrNo}) - Email: ${studentEmail} - Deleted by: ${req.user.email} - Reason: ${reason || 'Not provided'}`);
    
    res.json({ 
      message: 'Student deleted successfully',
      deletedStudent: {
        name: studentName,
        email: studentEmail,
        srNo: studentSrNo,
        deletedBy: req.user.email,
        deletedAt: new Date()
      }
    });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/students/:id/hide
// @desc    Soft delete / hide student
// @access  Private (Admin)
router.put('/:id/hide', authenticate, authorize('admin', 'super_admin'), addCollegeFilter, async (req, res) => {
  try {
    const { reason } = req.body;
    const query = buildCollegeQuery(req, { _id: req.params.id });
    const student = await Student.findOneAndUpdate(
      query,
      {
        $set: {
          visibilityStatus: 'hidden',
          hiddenAt: new Date(),
          hiddenBy: req.user._id,
          hiddenReason: reason || 'Hidden by admin'
        }
      },
      { new: true }
    );
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Error hiding student', error: error.message });
  }
});

// @route   PUT /api/students/:id/unhide
// @desc    Restore / unhide student
// @access  Private (Admin)
router.put('/:id/unhide', authenticate, authorize('admin', 'super_admin'), addCollegeFilter, async (req, res) => {
  try {
    const query = buildCollegeQuery(req, { _id: req.params.id });
    const student = await Student.findOneAndUpdate(
      query,
      {
        $set: { visibilityStatus: 'visible' },
        $unset: { hiddenAt: 1, hiddenBy: 1, hiddenReason: 1 }
      },
      { new: true }
    );
    if (!student) return res.status(404).json({ message: 'Student not found' });
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Error unhiding student', error: error.message });
  }
});

module.exports = router;

