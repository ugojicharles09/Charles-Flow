import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import { Invoice } from '../models/Invoice.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { asString, escapeRegex, isValidObjectId } from '../utils/validators.js';
import { logActivity } from '../utils/notifications.js';
import { getExchangeRates } from '../utils/currencies.js';

export async function getAdminOverview(req, res) {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    adminCount,
    totalBusinesses,
    activeBusinesses,
    suspendedBusinesses,
    totalCustomers,
    totalOrders,
    totalInvoices,
    revenueByBiz,
    bizCurrencies,
    ratePayload,
    recentActivity,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ status: 'active' }),
    User.countDocuments({ status: 'suspended' }),
    User.countDocuments({ role: 'admin' }),
    Business.countDocuments({}),
    Business.countDocuments({ status: 'active' }),
    Business.countDocuments({ status: 'suspended' }),
    Customer.countDocuments({}),
    Order.countDocuments({}),
    Invoice.countDocuments({}),
    Order.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$businessId', total: { $sum: '$totalAmount' } } },
    ]),
    Business.find({}, { _id: 1, currency: 1 }).lean(),
    getExchangeRates(),
    ActivityLog.find({}).sort({ createdAt: -1 }).limit(30).lean(),
  ]);

  const currencyMap = new Map(bizCurrencies.map((b) => [String(b._id), b.currency || 'USD']));
  const rates = ratePayload?.rates || {};
  const platformGmvUsd = revenueByBiz.reduce((sum, entry) => {
    const code = currencyMap.get(String(entry._id)) || 'USD';
    const rate = rates[code] || 1;
    return sum + (entry.total || 0) / rate;
  }, 0);

  return res.json({
    metrics: {
      totalUsers,
      activeUsers,
      suspendedUsers,
      adminCount,
      totalBusinesses,
      activeBusinesses,
      suspendedBusinesses,
      totalCustomers,
      totalOrders,
      totalInvoices,
      platformGmv: Math.round(platformGmvUsd * 100) / 100,
    },
    recentActivity,
  });
}

export async function listPlatformUsers(req, res) {
  const search = asString(req.query.search, 100);
  const role = asString(req.query.role, 20);
  const status = asString(req.query.status, 20);

  const query = {};
  if (role && ['owner', 'admin'].includes(role)) query.role = role;
  if (status && ['active', 'suspended'].includes(status)) query.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ fullName: rx }, { email: rx }];
  }

  const users = await User.find(query)
    .populate('businessId', 'name category plan status')
    .sort({ createdAt: 1 })
    .lean();

  return res.json({ users });
}

export async function listPlatformBusinesses(req, res) {
  const search = asString(req.query.search, 100);
  const status = asString(req.query.status, 20);
  const plan = asString(req.query.plan, 20);

  const query = {};
  if (status && ['active', 'suspended'].includes(status)) query.status = status;
  if (plan && ['free', 'pro'].includes(plan)) query.plan = plan;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    query.$or = [{ name: rx }, { category: rx }, { email: rx }];
  }

  const businesses = await Business.find(query)
    .populate('ownerId', 'fullName email status')
    .sort({ createdAt: -1 })
    .lean();

  const bizIds = businesses.map((b) => b._id);

  const [customerCounts, orderStats] = await Promise.all([
    Customer.aggregate([
      { $match: { businessId: { $in: bizIds } } },
      { $group: { _id: '$businessId', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { businessId: { $in: bizIds } } },
      {
        $group: {
          _id: '$businessId',
          orderCount: { $sum: 1 },
          revenue: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0] },
          },
        },
      },
    ]),
  ]);

  const custMap = new Map(customerCounts.map((c) => [String(c._id), c.count]));
  const ordMap = new Map(orderStats.map((o) => [String(o._id), o]));

  const enriched = businesses.map((b) => {
    const oStat = ordMap.get(String(b._id));
    return {
      ...b,
      customerCount: custMap.get(String(b._id)) || 0,
      orderCount: oStat?.orderCount || 0,
      revenue: Math.round((oStat?.revenue || 0) * 100) / 100,
    };
  });

  return res.json({ businesses: enriched });
}

export async function updateUserStatus(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user ID.' });
  }

  const status = req.body.status;
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ message: 'Status must be active or suspended.' });
  }

  if (String(req.user._id) === id && status === 'suspended') {
    return res.status(400).json({ message: 'You cannot suspend your own administrator account.' });
  }

  const user = await User.findByIdAndUpdate(id, { status }, { new: true });
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  await logActivity({
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `${status === 'suspended' ? 'Suspended' : 'Activated'} user ${user.email}`,
    entityType: 'user',
  });

  return res.json({ user });
}

export async function updateUserRole(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid user ID.' });
  }

  const role = req.body.role;
  if (!['owner', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Role must be owner or admin.' });
  }

  if (String(req.user._id) === id && role !== 'admin') {
    return res.status(400).json({ message: 'You cannot remove your own administrator role.' });
  }

  const user = await User.findByIdAndUpdate(id, { role }, { new: true });
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  await logActivity({
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Updated role for ${user.email} to ${role}`,
    entityType: 'user',
  });

  return res.json({ user });
}

export async function updateBusinessStatus(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid business ID.' });
  }

  const status = req.body.status;
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ message: 'Status must be active or suspended.' });
  }

  const business = await Business.findByIdAndUpdate(id, { status }, { new: true });
  if (!business) {
    return res.status(404).json({ message: 'Business workspace not found.' });
  }

  await logActivity({
    businessId: business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `${status === 'suspended' ? 'Suspended' : 'Activated'} workspace ${business.name}`,
    entityType: 'business',
  });

  return res.json({ business });
}

export async function updateBusinessPlan(req, res) {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid business ID.' });
  }

  const plan = req.body.plan;
  if (!['free', 'pro'].includes(plan)) {
    return res.status(400).json({ message: 'Plan must be free or pro.' });
  }

  const business = await Business.findByIdAndUpdate(id, { plan }, { new: true });
  if (!business) {
    return res.status(404).json({ message: 'Business workspace not found.' });
  }

  await logActivity({
    businessId: business._id,
    actorId: req.user._id,
    actorName: req.user.fullName,
    action: `Changed plan for ${business.name} to ${plan.toUpperCase()}`,
    entityType: 'business',
  });

  return res.json({ business });
}
