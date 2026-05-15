import express from 'express';
import { getDashboardStats, getInstitutes, getAdmins, getPayments } from '../controllers/superAdminController';
import { authenticate, authorize } from '../middlewares/auth';

const router = express.Router();

router.use(authenticate);
router.use(authorize('super_admin'));

router.get('/dashboard', getDashboardStats);
router.get('/institutes', getInstitutes);
router.get('/admins', getAdmins);
router.get('/payments', getPayments);

export default router;
