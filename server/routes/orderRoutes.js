import express from 'express';
import {
  listOrders,
  getOrder,
  createOrder,
  updateOrderStatus,
  deleteOrder,
} from '../controllers/orderController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/', asyncHandler(listOrders));
router.get('/:id', asyncHandler(getOrder));
router.post('/', asyncHandler(createOrder));
router.patch('/:id/status', asyncHandler(updateOrderStatus));
router.delete('/:id', asyncHandler(deleteOrder));

export default router;
