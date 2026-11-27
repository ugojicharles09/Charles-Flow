import express from 'express';
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  globalSearch,
} from '../controllers/notificationController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/', asyncHandler(listNotifications));
router.patch('/read-all', asyncHandler(markAllNotificationsRead));
router.patch('/:id/read', asyncHandler(markNotificationRead));
router.get('/search', asyncHandler(globalSearch));

export default router;
