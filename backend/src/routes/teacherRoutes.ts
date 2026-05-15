import express from 'express';
import { authenticate } from '../middlewares/auth';
import { tenantFilter } from '../middlewares/tenantFilter';

const router = express.Router();
const Teacher = require('../../models/Teacher');
require('../../models/User');
require('../../models/StaffCategory');
require('../../models/Course');
require('../../models/Category');

router.get('/', authenticate, tenantFilter, async (req: any, res, next) => {
  try {
    const { instituteType, status, includeInactive } = req.query;
    const query: any = {};

    if (req.tenantId) {
      query.collegeId = req.tenantId;
    }

    if (instituteType) {
      query['employment.instituteType'] = instituteType;
    }

    if (status) {
      query['employment.status'] = status;
    } else if (includeInactive !== 'true') {
      query['employment.status'] = { $ne: 'inactive' };
    }

    const teachers = await Teacher.find(query)
      .populate('userId', 'email profile uniqueId')
      .populate('staffCategoryId', 'name description')
      .populate({
        path: 'employment.courses',
        select: 'name categoryId',
        populate: { path: 'categoryId', select: 'name' }
      })
      .sort({ createdAt: -1 });

    res.json(teachers);
  } catch (error) {
    next(error);
  }
});

export default router;
