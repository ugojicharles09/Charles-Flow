import express from 'express';
import {
  listInvoices,
  getInvoice,
  createInvoice,
  updateInvoiceStatus,
  deleteInvoice,
} from '../controllers/invoiceController.js';
import { protect, requireBusiness } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.use(protect, requireBusiness);
router.get('/', asyncHandler(listInvoices));
router.get('/:id', asyncHandler(getInvoice));
router.post('/', asyncHandler(createInvoice));
router.patch('/:id/status', asyncHandler(updateInvoiceStatus));
router.delete('/:id', asyncHandler(deleteInvoice));

export default router;
