import express from 'express';
import { 
  getStudents, 
  getStudentById, 
  createStudent, 
  updateStudent, 
  deleteStudent 
} from '../controllers/studentController';
import { authenticate, authorize } from '../middlewares/auth';
import { tenantFilter } from '../middlewares/tenantFilter';

const router = express.Router();

// All student routes require authentication and tenant filtering
router.use(authenticate);
router.use(tenantFilter);

router.route('/')
  .get(getStudents)
  .post(authorize('super_admin', 'admin', 'accountant'), createStudent);

router.route('/:id')
  .get(getStudentById)
  .put(authorize('super_admin', 'admin', 'accountant'), updateStudent)
  .delete(authorize('super_admin', 'admin'), deleteStudent);

export default router;
