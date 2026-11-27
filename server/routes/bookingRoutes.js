import express from 'express';
import {
  listBookings,
  createBooking,
  updateBookingStatus,
  deleteBooking,
} from '../controllers/bookingController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/', asyncHandler(listBookings));
router.post('/', asyncHandler(createBooking));
router.patch('/:id/status', asyncHandler(updateBookingStatus));
router.delete('/:id', asyncHandler(deleteBooking));

export default router;
