import { Customer } from '../models/Customer.js';
import { Order } from '../models/Order.js';
import { Booking } from '../models/Booking.js';
import { Invoice } from '../models/Invoice.js';
import {
  asString,
  asEmail,
  isValidObjectId,
  escapeRegex,
} from '../utils/validators.js';
import { logActivity } from '../utils/notifications.js';

export async function listCustomers(req, res) {
  const businessId = req.business._id;
  const search = asString(req.query.search, 100);
  const segment = asString(req.query.segment, 20);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const query = { businessId };
  if (segment && ['new', 'regular', 'vip'].includes(segment)) {
    query.segment = segment;
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ fullName: rx }, { email: rx }, { phone: rx }];
  }

  const [total, customers] = await Promise.all([
    Customer.countDocuments(query),
    Customer.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  const customerIds = customers.map((c) => c._id);
  const orderStats = await Order.aggregate([
    { $match: { businessId, customerId: { $in: customerIds }, status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: '$customerId',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
      },
    },
  ]);

  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));
  const enriched = customers.map((c) => {
    const stat = statsMap.get(String(c._id));
    return {
      ...c,
      orderCount: stat?.orderCount || 0,
      totalSpent: stat?.totalSpent || 0,
    };
  });

  return res.json({
    customers: enriched,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

export async function getCustomer(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid customer ID.' });
  }

  const customer = await Customer.findOne({ _id: id, businessId: req.business._id }).lean();
  if (!customer) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  const [orders, bookings, invoices] = await Promise.all([
    Order.find({ businessId: req.business._id, customerId: id }).sort({ createdAt: -1 }).lean(),
    Booking.find({ businessId: req.business._id, customerId: id }).sort({ appointmentDate: -1 }).lean(),
    Invoice.find({ businessId: req.business._id, customerId: id }).sort({ issueDate: -1 }).lean(),
  ]);

  return res.json({
    customer,
    history: { orders, bookings, invoices },
  });
}

export async function createCustomer(req, res) {
  const fullName = asString(req.body.fullName, 120);
  const email = asEmail(req.body.email);
  const phone = asString(req.body.phone, 40);
  const address = asString(req.body.address, 300);
  const notes = asString(req.body.notes, 1000);
  const segment = ['new', 'regular', 'vip'].includes(req.body.segment)
    ? req.body.segment
    : 'new';

  if (!fullName || !email) {
    return res.status(400).json({ message: 'Customer full name and valid email are required.' });
  }

  const customer = await Customer.create({
    businessId: req.business._id,
    fullName,
    email,
    phone,
    address,
    notes,
    segment,
  });

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Added customer ${customer.fullName}`,
    entityType: 'customer',
    details: customer.email,
  });

  return res.status(201).json({ customer });
}

export async function updateCustomer(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid customer ID.' });
  }

  const fullName = asString(req.body.fullName, 120);
  const email = asEmail(req.body.email);
  const phone = asString(req.body.phone, 40);
  const address = asString(req.body.address, 300);
  const notes = asString(req.body.notes, 1000);
  const segment = ['new', 'regular', 'vip'].includes(req.body.segment)
    ? req.body.segment
    : undefined;

  if (!fullName || !email) {
    return res.status(400).json({ message: 'Customer full name and valid email are required.' });
  }

  const updateData = { fullName, email, phone, address, notes };
  if (segment) updateData.segment = segment;

  const customer = await Customer.findOneAndUpdate(
    { _id: id, businessId: req.business._id },
    updateData,
    { new: true, runValidators: true }
  );

  if (!customer) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  return res.json({ customer });
}

export async function deleteCustomer(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid customer ID.' });
  }

  const deleted = await Customer.findOneAndDelete({
    _id: id,
    businessId: req.business._id,
  });

  if (!deleted) {
    return res.status(404).json({ message: 'Customer not found.' });
  }

  await logActivity({
    businessId: req.business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Removed customer ${deleted.fullName}`,
    entityType: 'customer',
  });

  return res.json({ message: 'Customer deleted successfully.' });
}
