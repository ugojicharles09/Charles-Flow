import express from 'express';
import {
  getDashboardStats,
  getAnalyticsReport,
} from '../controllers/analyticsController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/dashboard', asyncHandler(getDashboardStats));
router.get('/reports', asyncHandler(getAnalyticsReport));

export default router;
