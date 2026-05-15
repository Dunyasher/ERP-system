import express from 'express';
import { getUnreadCount } from '../controllers/notificationController';
import { authenticate } from '../middlewares/auth';

const router = express.Router();

router.use(authenticate);

router.get('/unread/count', getUnreadCount);

export default router;
