import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  ShoppingCart,
  FilePlus2,
  CalendarPlus,
  Database,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { LoadingCardsSkeleton } from '../components/LoadingState';
import { StatusText } from '../components/StatusText';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatMoney, formatAxisTick } = useCurrency();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState('monthly'); // 'monthly' | 'weekly'
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      await api.post('/business/seed-sample');
      toast.success('Sample customers, products, orders, bookings, and invoices added.');
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSeeding(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <LoadingCardsSkeleton count={4} />
        <div className="h-80 bg-white rounded-xl border border-slate-200/80 animate-pulse" />
      </div>
    );
  }

  const { stats, charts, recentActivities, recentOrders, upcomingBookings } = data;
  const isEmptyWorkspace =
    stats.totalCustomers === 0 && stats.totalOrders === 0 && stats.upcomingBookings === 0;
  const chartData = chartMode === 'weekly' ? charts.weeklySeries : charts.monthlySeries;

  return (
    <div className="space-y-6">
      {/* Top Quick Actions Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Business Overview</h2>
          <p className="text-sm text-slate-500">
            Live operational performance calculated from your workspace records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101828] text-white text-xs font-medium hover:bg-[#1D2939] transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#86A4FF]" />
              Platform Admin
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/customers?new=1')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5 text-slate-500" />
            Add Customer
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders?new=1')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#3867FF] text-white text-xs font-medium hover:bg-[#2954E0] transition-colors whitespace-nowrap"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Create Order
          </button>
          <button
            type="button"
            onClick={() => navigate('/invoices?new=1')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-slate-500" />
            Create Invoice
          </button>
          <button
            type="button"
            onClick={() => navigate('/bookings?new=1')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-slate-500" />
            Add Booking
          </button>
        </div>
      </div>

      {/* Onboarding Banner for Brand-New Empty Workspaces */}
      {isEmptyWorkspace && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Your workspace is ready for your first records
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              Start by adding a customer or product, or populate sample records to explore how
              orders, stock tracking, and invoices connect.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#101828] text-white text-xs font-semibold hover:bg-[#1D2939] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? 'Loading sample data...' : 'Load Sample Data'}
          </button>
        </div>
      )}

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total Revenue</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {formatMoney(stats.totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            30d: <span className="font-mono text-slate-700">{formatMoney(stats.monthlyRevenue)}</span>
            {' · '}7d: <span className="font-mono text-slate-700">{formatMoney(stats.weeklyRevenue)}</span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total Orders</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {stats.totalOrders}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            <span className="text-emerald-700 font-medium">{stats.completedOrders} completed</span>
            {' · '}
            <span className="text-amber-700 font-medium">{stats.pendingOrders} pending</span>
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total Customers</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {stats.totalCustomers}
          </p>
          <button
            type="button"
            onClick={() => navigate('/customers')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
          >
            Manage directory
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Upcoming Bookings</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {stats.upcomingBookings}
          </p>
          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
          >
            View schedule
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Outstanding Invoices</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {formatMoney(stats.outstandingInvoicesAmount)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {stats.outstandingInvoicesCount} unpaid or overdue
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#101828]">
                Revenue & Sales Trends
              </h3>
              <p className="text-xs text-slate-500">
                Completed order revenue across {chartMode === 'weekly' ? 'the last 7 days' : 'the last 6 months'}
              </p>
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setChartMode('monthly')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  chartMode === 'monthly'
                    ? 'bg-white text-[#101828] shadow-sm'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setChartMode('weekly')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  chartMode === 'weekly'
                    ? 'bg-white text-[#101828] shadow-sm'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                Weekly
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cfRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3867FF" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3867FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  tickFormatter={(v) => formatAxisTick(v)}
                />
                <Tooltip
                  formatter={(value) => [formatMoney(value), 'Revenue']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3867FF"
                  strokeWidth={2.25}
                  fill="url(#cfRevGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6">
          <div className="mb-5">
            <h3 className="font-display text-base font-semibold text-[#101828]">Order Volume</h3>
            <p className="text-xs text-slate-500">Orders created per period</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="orders" name="Orders" fill="#101828" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Orders */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#101828]">Recent Orders</h3>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
            >
              View all
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 text-center">No orders recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentOrders.map((order) => (
                <div
                  key={order._id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#101828] truncate">
                      {order.customerName}
                    </p>
                    <p className="font-mono text-xs text-slate-400">
                      {order.orderNumber} · {order.items?.length || 0} items
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums text-sm font-medium text-[#101828]">
                      {formatMoney(order.totalAmount)}
                    </span>
                    <StatusText status={order.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Bookings */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#101828]">Upcoming Bookings</h3>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
            >
              Schedule
            </button>
          </div>
          {upcomingBookings.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 text-center">No upcoming appointments.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingBookings.map((b) => (
                <div key={b._id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#101828] truncate">{b.serviceName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {b.customerName} · {b.appointmentDate} at {b.appointmentTime}
                    </p>
                  </div>
                  <StatusText status={b.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-display text-sm font-semibold text-[#101828]">Recent Activity</h3>
          </div>
          {recentActivities.length === 0 ? (
            <p className="p-6 text-sm text-slate-500 text-center">No activity logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.slice(0, 6).map((act) => (
                <div key={act._id} className="px-5 py-3">
                  <p className="text-xs font-medium text-[#101828]">{act.action}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {act.details ? `${act.details} · ` : ''}
                    {new Date(act.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
