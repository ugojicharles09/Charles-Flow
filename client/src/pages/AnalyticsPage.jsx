import { useState, useEffect, useCallback } from 'react';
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
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { LoadingCardsSkeleton } from '../components/LoadingState';

export function AnalyticsPage() {
  const { formatMoney, formatAxisTick } = useCurrency();
  const toast = useToast();

  const [range, setRange] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    if (range === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    try {
      const res = await api.get('/analytics/reports', {
        params: {
          range,
          ...(range === 'custom' ? { startDate, endDate } : {}),
        },
      });
      setReport(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Analytics & Reports</h2>
          <p className="text-sm text-slate-500">
            Revenue growth, order breakdowns, best-selling catalog items, and booking metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
            {[
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: '1y', label: '1 Year' },
              { id: 'custom', label: 'Custom' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  range === item.id
                    ? 'bg-[#101828] text-white'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {range === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {loading || !report ? (
        <LoadingCardsSkeleton count={4} />
      ) : (
        <>
          {/* Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200/80 p-5">
              <p className="text-xs font-medium text-slate-500">Total Revenue</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
                {formatMoney(report.summary.totalRevenue)}
              </p>
              <p
                className={`text-xs font-medium mt-2 ${
                  report.summary.revenueGrowthPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {report.summary.revenueGrowthPct >= 0 ? '+' : ''}
                {report.summary.revenueGrowthPct}% vs previous period
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5">
              <p className="text-xs font-medium text-slate-500">Orders Overview</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
                {report.summary.totalOrders}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {report.summary.completedOrders} completed · Avg{' '}
                <span className="font-mono">{formatMoney(report.summary.averageOrderValue)}</span>
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5">
              <p className="text-xs font-medium text-slate-500">Customer Growth</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
                {report.summary.newCustomers} new
              </p>
              <p
                className={`text-xs font-medium mt-2 ${
                  report.summary.customerGrowthPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {report.summary.customerGrowthPct >= 0 ? '+' : ''}
                {report.summary.customerGrowthPct}% vs previous period
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200/80 p-5">
              <p className="text-xs font-medium text-slate-500">Bookings in Period</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
                {report.summary.totalBookings}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                {report.summary.catalogCount} active catalog items
              </p>
            </div>
          </div>

          {/* Performance Timeline Chart */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Performance Timeline
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Revenue generated across the selected timeframe
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={report.performanceTimeline}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="cfAnalyticsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3867FF" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#3867FF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={(v) => formatAxisTick(v)}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'revenue' ? formatMoney(value) : value,
                      name === 'revenue' ? 'Revenue' : name,
                    ]}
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
                    fill="url(#cfAnalyticsGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Breakdowns Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Best-Selling Products */}
            <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 p-5 sm:p-6">
              <h3 className="font-display text-base font-semibold text-[#101828] mb-1">
                Best-Selling Products & Services
              </h3>
              <p className="text-xs text-slate-500 mb-4">Ranked by completed order revenue</p>
              {report.bestSellingProducts.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No completed orders in this timeframe yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {report.bestSellingProducts.map((p, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-[#101828] truncate">
                          {idx + 1}. {p.name}
                        </p>
                        <p className="text-xs text-slate-500 capitalize">
                          {p.type} · {p.unitsSold} sold
                        </p>
                      </div>
                      <span className="font-mono tabular-nums font-semibold text-[#101828] shrink-0">
                        {formatMoney(p.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Orders & Booking Status Charts */}
            <div className="lg:col-span-6 grid grid-cols-1 gap-5">
              <div className="bg-white rounded-xl border border-slate-200/80 p-5">
                <h3 className="font-display text-sm font-semibold text-[#101828] mb-3">
                  Orders by Status
                </h3>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.ordersOverview}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="status" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Orders" fill="#101828" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 p-5">
                <h3 className="font-display text-sm font-semibold text-[#101828] mb-3">
                  Booking Statistics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {report.bookingStats.map((b) => (
                    <div key={b.status} className="bg-slate-50 rounded-lg p-3 border border-slate-200/60">
                      <p className="text-xs text-slate-500">{b.status}</p>
                      <p className="font-mono tabular-nums text-lg font-semibold text-[#101828] mt-0.5">
                        {b.count}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
