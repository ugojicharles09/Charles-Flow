import express from 'express';
import {
  getBusiness,
  updateBusiness,
  updateBusinessCurrency,
  seedWorkspaceSample,
} from '../controllers/businessController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/', asyncHandler(getBusiness));
router.put('/', asyncHandler(updateBusiness));
router.patch('/currency', asyncHandler(updateBusinessCurrency));
router.post('/seed-sample', asyncHandler(seedWorkspaceSample));

export default router;
