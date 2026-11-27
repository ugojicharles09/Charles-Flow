import { Order } from '../models/Order.js';
import { Customer } from '../models/Customer.js';
import { Booking } from '../models/Booking.js';
import { Invoice } from '../models/Invoice.js';
import { Product } from '../models/Product.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { syncOverdueInvoices } from '../utils/notifications.js';

export async function getDashboardStats(req, res) {
  const businessId = req.business._id;
  await syncOverdueInvoices(businessId);

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    allOrders,
    totalCustomers,
    upcomingBookingsCount,
    outstandingInvoicesAgg,
    recentActivities,
    recentOrders,
    upcomingBookingsList,
  ] = await Promise.all([
    Order.find({ businessId }).lean(),
    Customer.countDocuments({ businessId }),
    Booking.countDocuments({
      businessId,
      appointmentDate: { $gte: todayStr },
      status: { $in: ['pending', 'confirmed'] },
    }),
    Invoice.aggregate([
      {
        $match: {
          businessId,
          status: { $in: ['unpaid', 'overdue'] },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]),
    ActivityLog.find({ businessId }).sort({ createdAt: -1 }).limit(8).lean(),
    Order.find({ businessId }).sort({ createdAt: -1 }).limit(5).lean(),
    Booking.find({
      businessId,
      appointmentDate: { $gte: todayStr },
      status: { $in: ['pending', 'confirmed'] },
    })
      .sort({ appointmentDate: 1, appointmentTime: 1 })
      .limit(5)
      .lean(),
  ]);

  const completedOrders = allOrders.filter((o) => o.status === 'completed');
  const pendingOrders = allOrders.filter((o) => o.status === 'pending' || o.status === 'processing');
  const nonCancelledOrders = allOrders.filter((o) => o.status !== 'cancelled');

  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const weeklyRevenue = completedOrders
    .filter((o) => new Date(o.completedAt || o.createdAt) >= sevenDaysAgo)
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const monthlyRevenue = completedOrders
    .filter((o) => new Date(o.completedAt || o.createdAt) >= thirtyDaysAgo)
    .reduce((sum, o) => sum + o.totalAmount, 0);

  // Build 6-month revenue & order trend from actual database records
  const monthlySeries = [];
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const nextDt = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const label = dt.toLocaleString('en-US', { month: 'short' });

    const monthCompleted = completedOrders.filter((o) => {
      const d = new Date(o.completedAt || o.createdAt);
      return d >= dt && d < nextDt;
    });
    const monthAll = nonCancelledOrders.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= dt && d < nextDt;
    });

    monthlySeries.push({
      label,
      revenue: Math.round(monthCompleted.reduce((s, o) => s + o.totalAmount, 0) * 100) / 100,
      orders: monthAll.length,
    });
  }

  // Build last 7 days revenue trend
  const weeklySeries = [];
  for (let i = 6; i >= 0; i--) {
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
    const label = dayStart.toLocaleString('en-US', { weekday: 'short' });
    const dayOrders = completedOrders.filter((o) => {
      const d = new Date(o.completedAt || o.createdAt);
      return d >= dayStart && d < dayEnd;
    });
    weeklySeries.push({
      label,
      revenue: Math.round(dayOrders.reduce((s, o) => s + o.totalAmount, 0) * 100) / 100,
      orders: dayOrders.length,
    });
  }

  return res.json({
    stats: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      weeklyRevenue: Math.round(weeklyRevenue * 100) / 100,
      monthlyRevenue: Math.round(monthlyRevenue * 100) / 100,
      totalOrders: allOrders.length,
      pendingOrders: pendingOrders.length,
      completedOrders: completedOrders.length,
      totalCustomers,
      upcomingBookings: upcomingBookingsCount,
      outstandingInvoicesCount: outstandingInvoicesAgg[0]?.count || 0,
      outstandingInvoicesAmount:
        Math.round((outstandingInvoicesAgg[0]?.totalAmount || 0) * 100) / 100,
    },
    charts: {
      monthlySeries,
      weeklySeries,
    },
    recentActivities,
    recentOrders,
    upcomingBookings: upcomingBookingsList,
  });
}

export async function getAnalyticsReport(req, res) {
  const businessId = req.business._id;
  const range = typeof req.query.range === 'string' ? req.query.range : '30d';

  const now = new Date();
  let startDate;
  let endDate = now;

  if (range === 'custom' && req.query.startDate && req.query.endDate) {
    const s = new Date(req.query.startDate);
    const e = new Date(req.query.endDate);
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
      startDate = s;
      endDate = new Date(e.getTime() + 24 * 60 * 60 * 1000 - 1);
    }
  }

  if (!startDate) {
    const daysMap = { '7d': 7, '30d': 30, '90d': 90, '1y': 365 };
    const days = daysMap[range] || 30;
    startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  }

  const periodMs = Math.max(24 * 60 * 60 * 1000, endDate.getTime() - startDate.getTime());
  const prevStartDate = new Date(startDate.getTime() - periodMs);

  const [ordersInRange, prevCompletedOrders, customersInRange, prevCustomers, bookingsInRange, productsCount] =
    await Promise.all([
      Order.find({
        businessId,
        createdAt: { $gte: startDate, $lte: endDate },
      }).lean(),
      Order.find({
        businessId,
        status: 'completed',
        createdAt: { $gte: prevStartDate, $lt: startDate },
      }).lean(),
      Customer.find({
        businessId,
        createdAt: { $gte: startDate, $lte: endDate },
      }).lean(),
      Customer.countDocuments({
        businessId,
        createdAt: { $gte: prevStartDate, $lt: startDate },
      }),
      Booking.find({
        businessId,
        createdAt: { $gte: startDate, $lte: endDate },
      }).lean(),
      Product.countDocuments({ businessId }),
    ]);

  const completedInRange = ordersInRange.filter((o) => o.status === 'completed');
  const totalRevenue = completedInRange.reduce((sum, o) => sum + o.totalAmount, 0);
  const prevRevenue = prevCompletedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const revenueGrowthPct =
    prevRevenue > 0
      ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 1000) / 10
      : totalRevenue > 0
      ? 100
      : 0;

  const customerGrowthPct =
    prevCustomers > 0
      ? Math.round(((customersInRange.length - prevCustomers) / prevCustomers) * 1000) / 10
      : customersInRange.length > 0
      ? 100
      : 0;

  // Orders overview by status
  const statusCounts = { pending: 0, processing: 0, completed: 0, cancelled: 0 };
  for (const o of ordersInRange) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  }
  const ordersOverview = Object.entries(statusCounts).map(([status, count]) => ({
    status: status.charAt(0).toUpperCase() + status.slice(1),
    count,
  }));

  // Best-selling products
  const productTotals = new Map();
  for (const o of completedInRange) {
    for (const item of o.items) {
      const key = String(item.productId);
      const curr = productTotals.get(key) || {
        name: item.name,
        type: item.type,
        unitsSold: 0,
        revenue: 0,
      };
      curr.unitsSold += item.quantity;
      curr.revenue += item.lineTotal;
      productTotals.set(key, curr);
    }
  }
  const bestSellingProducts = Array.from(productTotals.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6)
    .map((p) => ({
      ...p,
      revenue: Math.round(p.revenue * 100) / 100,
    }));

  // Booking statistics
  const bookingCounts = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
  for (const b of bookingsInRange) {
    bookingCounts[b.status] = (bookingCounts[b.status] || 0) + 1;
  }

  // Timeline buckets (daily for <= 31 days, monthly otherwise)
  const totalDays = Math.ceil(periodMs / (24 * 60 * 60 * 1000));
  const performanceTimeline = [];

  if (totalDays <= 35) {
    const map = new Map();
    for (let i = 0; i <= totalDays; i++) {
      const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      map.set(key, { label, revenue: 0, orders: 0, customers: 0 });
    }
    for (const o of ordersInRange) {
      const key = new Date(o.createdAt).toISOString().slice(0, 10);
      if (map.has(key)) {
        const entry = map.get(key);
        entry.orders += 1;
        if (o.status === 'completed') entry.revenue += o.totalAmount;
      }
    }
    for (const c of customersInRange) {
      const key = new Date(c.createdAt).toISOString().slice(0, 10);
      if (map.has(key)) map.get(key).customers += 1;
    }
    for (const val of map.values()) {
      performanceTimeline.push({
        ...val,
        revenue: Math.round(val.revenue * 100) / 100,
      });
    }
  } else {
    const map = new Map();
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    while (cursor <= endDate) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      const label = cursor.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      map.set(key, { label, revenue: 0, orders: 0, customers: 0 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    for (const o of ordersInRange) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (map.has(key)) {
        const entry = map.get(key);
        entry.orders += 1;
        if (o.status === 'completed') entry.revenue += o.totalAmount;
      }
    }
    for (const c of customersInRange) {
      const d = new Date(c.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (map.has(key)) map.get(key).customers += 1;
    }
    for (const val of map.values()) {
      performanceTimeline.push({
        ...val,
        revenue: Math.round(val.revenue * 100) / 100,
      });
    }
  }

  return res.json({
    summary: {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      revenueGrowthPct,
      totalOrders: ordersInRange.length,
      completedOrders: completedInRange.length,
      newCustomers: customersInRange.length,
      customerGrowthPct,
      totalBookings: bookingsInRange.length,
      catalogCount: productsCount,
      averageOrderValue:
        completedInRange.length > 0
          ? Math.round((totalRevenue / completedInRange.length) * 100) / 100
          : 0,
    },
    ordersOverview,
    bestSellingProducts,
    bookingStats: Object.entries(bookingCounts).map(([status, count]) => ({
      status: status.charAt(0).toUpperCase() + status.slice(1),
      count,
    })),
    performanceTimeline,
  });
}
