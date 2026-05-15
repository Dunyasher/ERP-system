import express from 'express';
import { getProfile, updateProfile, getStats } from '../controllers/settingsController';
import { authenticate } from '../middlewares/auth';

const router = express.Router();

router.use(authenticate);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/stats', getStats);

export default router;
