import express from 'express';
import { login, getMe, registerCollege } from '../controllers/authController';
import { authenticate } from '../middlewares/auth';

const router = express.Router();

// Public routes
router.post('/login', login);
router.post('/college/register', registerCollege);

// Private routes
router.get('/me', authenticate, getMe);

export default router;
