import express from 'express';
import authRoutes from './authRoutes';
import studentRoutes from './studentRoutes';
import superAdminRoutes from './superAdminRoutes';
import settingsRoutes from './settingsRoutes';
import notificationRoutes from './notificationRoutes';
import dashboardRoutes from './dashboardRoutes';
import teacherRoutes from './teacherRoutes';
import staffCategoryRoutes from './staffCategoryRoutes';

const router = express.Router();

// Mount sub-routers
router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/super-admin', superAdminRoutes);
router.use('/settings', settingsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/teachers', teacherRoutes);
router.use('/staff-categories', staffCategoryRoutes);

// Legacy JS routes
const instituteTypeRoutes = require('../../routes/instituteTypes');
const accountantRoutes = require('../../routes/accountant');
const attendanceRoutes = require('../../routes/attendance');
const auditRoutes = require('../../routes/audit');
const blogRoutes = require('../../routes/blog');
const categoriesRoutes = require('../../routes/categories');
const classesRoutes = require('../../routes/classes');
const collegesRoutes = require('../../routes/colleges');
const coursesRoutes = require('../../routes/courses');
const expensesRoutes = require('../../routes/expenses');
const feesRoutes = require('../../routes/fees');
const lessonsRoutes = require('../../routes/lessons');
const pagesRoutes = require('../../routes/pages');
const qrcodeRoutes = require('../../routes/qrcode');
const reportsRoutes = require('../../routes/reports');
const staffRequestsRoutes = require('../../routes/staffRequests');
const uploadRoutes = require('../../routes/upload');

// Helper to handle both ESM and CJS imports
const mount = (path: string, routeModule: any) => {
  router.use(path, routeModule.default || routeModule);
};

mount('/institute-types', instituteTypeRoutes);
mount('/accountant', accountantRoutes);
mount('/attendance', attendanceRoutes);
mount('/audit', auditRoutes);
mount('/blog', blogRoutes);
mount('/categories', categoriesRoutes);
mount('/classes', classesRoutes);
mount('/colleges', collegesRoutes);
mount('/courses', coursesRoutes);
mount('/expenses', expensesRoutes);
mount('/fees', feesRoutes);
mount('/lessons', lessonsRoutes);
mount('/pages', pagesRoutes);
mount('/qrcode', qrcodeRoutes);
mount('/reports', reportsRoutes);
mount('/staff-requests', staffRequestsRoutes);
mount('/upload', uploadRoutes);

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'API Router is working' });
});

export default router;
