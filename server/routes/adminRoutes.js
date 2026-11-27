import express from 'express';
import {
  getAdminOverview,
  listPlatformUsers,
  listPlatformBusinesses,
  updateUserStatus,
  updateUserRole,
  updateBusinessStatus,
  updateBusinessPlan,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireRole('admin'));
router.get('/overview', asyncHandler(getAdminOverview));
router.get('/users', asyncHandler(listPlatformUsers));
router.get('/businesses', asyncHandler(listPlatformBusinesses));
router.patch('/users/:id/status', asyncHandler(updateUserStatus));
router.patch('/users/:id/role', asyncHandler(updateUserRole));
router.patch('/businesses/:id/status', asyncHandler(updateBusinessStatus));
router.patch('/businesses/:id/plan', asyncHandler(updateBusinessPlan));

export default router;
