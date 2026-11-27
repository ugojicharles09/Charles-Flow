import express from 'express';
import {
  register,
  login,
  demoLogin,
  logout,
  me,
  getAdminSetupStatus,
  claimInitialAdmin,
  forgotPassword,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.post('/register', authRateLimiter, asyncHandler(register));
router.post('/login', authRateLimiter, asyncHandler(login));
router.post('/demo', authRateLimiter, asyncHandler(demoLogin));
router.post('/logout', asyncHandler(logout));
router.post('/forgot-password', authRateLimiter, asyncHandler(forgotPassword));
router.get('/admin-status', asyncHandler(getAdminSetupStatus));
router.post('/claim-admin', authRateLimiter, asyncHandler(claimInitialAdmin));

router.get('/me', protect, asyncHandler(me));
router.put('/profile', protect, asyncHandler(updateProfile));
router.put('/password', protect, asyncHandler(changePassword));

export default router;
