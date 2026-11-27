import { Notification } from '../models/Notification.js';
import { Customer } from '../models/Customer.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Invoice } from '../models/Invoice.js';
import { asString, isValidObjectId, escapeRegex } from '../utils/validators.js';
import { syncOverdueInvoices } from '../utils/notifications.js';

export async function listNotifications(req, res) {
  const businessId = req.business._id;
  await syncOverdueInvoices(businessId);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ businessId }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ businessId, isRead: false }),
  ]);

  return res.json({ notifications, unreadCount });
}

export async function markNotificationRead(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid notification ID.' });
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: id, businessId: req.business._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ message: 'Notification not found.' });
  }

  return res.json({ notification });
}

export async function markAllNotificationsRead(req, res) {
  await Notification.updateMany(
    { businessId: req.business._id, isRead: false },
    { isRead: true }
  );

  return res.json({ message: 'All notifications marked as read.' });
}

export async function globalSearch(req, res) {
  const businessId = req.business._id;
  const q = asString(req.query.q, 80);
  if (!q || q.length < 2) {
    return res.json({ customers: [], products: [], orders: [], invoices: [] });
  }

  const rx = new RegExp(escapeRegex(q), 'i');

  const [customers, products, orders, invoices] = await Promise.all([
    Customer.find({ businessId, $or: [{ fullName: rx }, { email: rx }] })
      .limit(5)
      .select('fullName email segment')
      .lean(),
    Product.find({ businessId, $or: [{ name: rx }, { category: rx }] })
      .limit(5)
      .select('name type price category')
      .lean(),
    Order.find({ businessId, $or: [{ orderNumber: rx }, { customerName: rx }] })
      .limit(5)
      .select('orderNumber customerName totalAmount status')
      .lean(),
    Invoice.find({ businessId, $or: [{ invoiceNumber: rx }, { customerName: rx }] })
      .limit(5)
      .select('invoiceNumber customerName totalAmount status')
      .lean(),
  ]);

  return res.json({ customers, products, orders, invoices });
}
