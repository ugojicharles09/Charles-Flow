import { Notification } from '../models/Notification.js';
import { Invoice } from '../models/Invoice.js';
import { ActivityLog } from '../models/ActivityLog.js';

export async function createNotification({
  businessId,
  type,
  title,
  message,
  link = '/dashboard',
  relatedId = '',
}) {
  if (!businessId) return null;

  if (relatedId && (type === 'invoice_overdue' || type === 'low_stock')) {
    const existing = await Notification.findOne({
      businessId,
      type,
      relatedId: String(relatedId),
      isRead: false,
    });
    if (existing) return existing;
  }

  return Notification.create({
    businessId,
    type,
    title,
    message,
    link,
    relatedId: relatedId ? String(relatedId) : '',
  });
}

export async function syncOverdueInvoices(businessId) {
  const now = new Date();
  const overdueCandidates = await Invoice.find({
    businessId,
    status: 'unpaid',
    dueDate: { $lt: now },
  });

  for (const inv of overdueCandidates) {
    inv.status = 'overdue';
    await inv.save();
    await createNotification({
      businessId,
      type: 'invoice_overdue',
      title: `Invoice ${inv.invoiceNumber} is overdue`,
      message: `${inv.customerName}'s invoice for $${inv.totalAmount.toFixed(2)} passed its due date.`,
      link: '/invoices',
      relatedId: inv._id,
    });
  }
}

export async function logActivity({
  businessId = null,
  actorId = null,
  actorName = 'System',
  action,
  entityType = 'system',
  details = '',
}) {
  try {
    await ActivityLog.create({
      businessId,
      actorId,
      actorName,
      action,
      entityType,
      details,
    });
  } catch {
    // Non-blocking activity log
  }
}
