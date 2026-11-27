import { Invoice } from '../models/Invoice.js';
import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import {
  asString,
  asPositiveNumber,
  asPositiveInt,
  isValidObjectId,
  escapeRegex,
} from '../utils/validators.js';
import { syncOverdueInvoices, logActivity } from '../utils/notifications.js';

export async function listInvoices(req, res) {
  const businessId = req.business._id;
  await syncOverdueInvoices(businessId);

  const status = asString(req.query.status, 20);
  const search = asString(req.query.search, 100);

  const query = { businessId };
  if (status && ['paid', 'unpaid', 'overdue'].includes(status)) {
    query.status = status;
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ invoiceNumber: rx }, { customerName: rx }];
  }

  const invoices = await Invoice.find(query).sort({ issueDate: -1 }).lean();
  return res.json({ invoices });
}

export async function getInvoice(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid invoice ID.' });
  }

  await syncOverdueInvoices(req.business._id);
  const invoice = await Invoice.findOne({ _id: id, businessId: req.business._id }).lean();
  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found.' });
  }

  return res.json({ invoice });
}

export async function createInvoice(req, res) {
  const businessId = req.business._id;
  const orderId = req.body.orderId;
  const issueDate = req.body.issueDate ? new Date(req.body.issueDate) : new Date();
  const dueDate = req.body.dueDate
    ? new Date(req.body.dueDate)
    : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const notes = asString(req.body.notes, 1000);

  if (Number.isNaN(issueDate.getTime()) || Number.isNaN(dueDate.getTime())) {
    return res.status(400).json({ message: 'Invalid issue or due date.' });
  }

  let customer = null;
  let items = [];
  let subtotal = 0;
  let discount = asPositiveNumber(req.body.discount, 0);
  let linkedOrderId = null;

  if (orderId) {
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order reference.' });
    }
    const order = await Order.findOne({ _id: orderId, businessId });
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }
    customer = await Customer.findOne({ _id: order.customerId, businessId });
    linkedOrderId = order._id;
    items = order.items.map((i) => ({
      description: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    }));
    subtotal = order.subtotal;
    discount = order.discount;
  } else {
    const customerId = req.body.customerId;
    if (!isValidObjectId(customerId)) {
      return res.status(400).json({ message: 'Please select a valid customer.' });
    }
    customer = await Customer.findOne({ _id: customerId, businessId });
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      return res.status(400).json({ message: 'Invoice must contain at least one line item.' });
    }

    for (const row of rawItems) {
      const description = asString(row?.description, 200);
      const quantity = Math.max(1, asPositiveInt(row?.quantity, 1));
      const unitPrice = asPositiveNumber(row?.unitPrice, -1);
      if (!description || unitPrice < 0) {
        return res.status(400).json({ message: 'Each invoice item requires a description and valid price.' });
      }
      const lineTotal = Math.round(quantity * unitPrice * 100) / 100;
      subtotal += lineTotal;
      items.push({ description, quantity, unitPrice, lineTotal });
    }
    subtotal = Math.round(subtotal * 100) / 100;
    discount = Math.min(subtotal, discount);
  }

  const totalAmount = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
  const count = await Invoice.countDocuments({ businessId });
  const year = new Date().getFullYear();
  const invoiceNumber = `INV-${year}-${String(count + 1).padStart(3, '0')}`;

  const initialStatus = dueDate < new Date() ? 'overdue' : 'unpaid';

  const invoice = await Invoice.create({
    businessId,
    invoiceNumber,
    orderId: linkedOrderId,
    customerId: customer._id,
    customerName: customer.fullName,
    customerEmail: customer.email,
    customerAddress: customer.address || '',
    issueDate,
    dueDate,
    items,
    subtotal,
    discount,
    totalAmount,
    status: initialStatus,
    notes,
  });

  await logActivity({
    businessId,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Generated invoice ${invoice.invoiceNumber}`,
    entityType: 'invoice',
    details: `${customer.fullName} · $${invoice.totalAmount.toFixed(2)}`,
  });

  return res.status(201).json({ invoice });
}

export async function updateInvoiceStatus(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid invoice ID.' });
  }

  const status = req.body.status;
  if (!['paid', 'unpaid', 'overdue'].includes(status)) {
    return res.status(400).json({ message: 'Invalid invoice status.' });
  }

  const invoice = await Invoice.findOne({ _id: id, businessId: req.business._id });
  if (!invoice) {
    return res.status(404).json({ message: 'Invoice not found.' });
  }

  invoice.status = status;
  invoice.paidAt = status === 'paid' ? new Date() : null;
  await invoice.save();

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Marked invoice ${invoice.invoiceNumber} as ${status}`,
    entityType: 'invoice',
    details: `$${invoice.totalAmount.toFixed(2)}`,
  });

  return res.json({ invoice });
}

export async function deleteInvoice(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid invoice ID.' });
  }

  const deleted = await Invoice.findOneAndDelete({
    _id: id,
    businessId: req.business._id,
  });
  if (!deleted) {
    return res.status(404).json({ message: 'Invoice not found.' });
  }

  return res.json({ message: 'Invoice deleted successfully.' });
}
