import express from 'express';
import { authenticate } from '../middlewares/auth';

const router = express.Router();
const StaffCategory = require('../../models/StaffCategory');

router.get('/', authenticate, async (req: any, res, next) => {
  try {
    const { instituteType, includeInactive } = req.query;
    const query: any = {};

    if (includeInactive !== 'true') {
      query.isActive = true;
    }
    if (instituteType) {
      query.instituteType = instituteType;
    }

    const categories = await StaffCategory.find(query).sort({ name: 1 });
    res.json(categories);
  } catch (error) {
    next(error);
  }
});

export default router;
