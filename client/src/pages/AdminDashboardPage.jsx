import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Search, Users, Building2, Activity } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { LoadingCardsSkeleton } from '../components/LoadingState';
import { StatusText } from '../components/StatusText';

export function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { formatMoney } = useCurrency();
  const toast = useToast();

  const [tab, setTab] = useState('users'); // 'users' | 'businesses' | 'activity'
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 220);
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [activityFilter, setActivityFilter] = useState('all');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, usrRes, bizRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users', {
          params: {
            search: debouncedSearch,
            status: statusFilter === 'all' ? '' : statusFilter,
            role: roleFilter === 'all' ? '' : roleFilter,
          },
        }),
        api.get('/admin/businesses', {
          params: {
            search: debouncedSearch,
            status: statusFilter === 'all' ? '' : statusFilter,
            plan: planFilter === 'all' ? '' : planFilter,
          },
        }),
      ]);
      setOverview(ovRes.data);
      setUsers(usrRes.data.users || []);
      setBusinesses(bizRes.data.businesses || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load platform admin data.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, roleFilter, planFilter, toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const toggleUserStatus = async (target) => {
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    try {
      await api.patch(`/admin/users/${target._id}/status`, { status: nextStatus });
      toast.success(`User ${target.email} is now ${nextStatus}.`);
      await loadAdminData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRoleChange = async (target, nextRole) => {
    try {
      await api.patch(`/admin/users/${target._id}/role`, { role: nextRole });
      toast.success(`Updated ${target.fullName} to ${nextRole}.`);
      await loadAdminData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const toggleBusinessStatus = async (biz) => {
    const nextStatus = biz.status === 'active' ? 'suspended' : 'active';
    try {
      await api.patch(`/admin/businesses/${biz._id}/status`, { status: nextStatus });
      toast.success(`Workspace ${biz.name} is now ${nextStatus}.`);
      await loadAdminData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handlePlanChange = async (biz, nextPlan) => {
    try {
      await api.patch(`/admin/businesses/${biz._id}/plan`, { plan: nextPlan });
      toast.success(`${biz.name} switched to ${nextPlan.toUpperCase()} plan.`);
      await loadAdminData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading && !overview) {
    return <LoadingCardsSkeleton count={4} />;
  }

  const metrics = overview?.metrics || {};
  const recentActivity = (overview?.recentActivity || []).filter((act) =>
    activityFilter === 'all' ? true : act.entityType === activityFilter
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#101828] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#101828]">
              Platform Administration
            </h2>
            <p className="text-sm text-slate-500">
              Primary administrator console for managing users, workspaces, plans, and activity.
            </p>
          </div>
        </div>
      </div>

      {/* Platform Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Total Platform Users</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {metrics.totalUsers ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {metrics.activeUsers ?? 0} active · {metrics.suspendedUsers ?? 0} suspended ·{' '}
            {metrics.adminCount ?? 0} admin
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Business Workspaces</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {metrics.totalBusinesses ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {metrics.activeBusinesses ?? 0} active · {metrics.suspendedBusinesses ?? 0} suspended
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Platform Records</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {metrics.totalOrders ?? 0} orders
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {metrics.totalCustomers ?? 0} customers · {metrics.totalInvoices ?? 0} invoices
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 p-5">
          <p className="text-xs font-medium text-slate-500">Platform Completed Volume</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#101828] mt-1.5">
            {formatMoney(metrics.platformGmv || 0, { fromCode: 'USD' })}
          </p>
          <p className="text-xs text-slate-500 mt-2">Verified completed orders</p>
        </div>
      </div>

      {/* Tabs + Filters Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
          {[
            { id: 'users', label: `Users (${users.length})`, icon: Users },
            { id: 'businesses', label: `Workspaces (${businesses.length})`, icon: Building2 },
            { id: 'activity', label: 'Platform Activity', icon: Activity },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-[#101828] shadow-sm'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {tab !== 'activity' ? (
            <>
              <div className="relative w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tab === 'users' ? 'Search users...' : 'Search workspaces...'}
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-[#3867FF]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>

              {tab === 'users' && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                >
                  <option value="all">All roles</option>
                  <option value="admin">Admin</option>
                  <option value="owner">Owner</option>
                </select>
              )}

              {tab === 'businesses' && (
                <select
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                >
                  <option value="all">All plans</option>
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                </select>
              )}
            </>
          ) : (
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
            >
              <option value="all">All events</option>
              <option value="user">Users</option>
              <option value="business">Workspaces</option>
              <option value="order">Orders</option>
              <option value="booking">Bookings</option>
              <option value="invoice">Invoices</option>
              <option value="customer">Customers</option>
            </select>
          )}
        </div>
      </div>

      {/* Users Table */}
      {tab === 'users' && (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Workspace</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u, idx) => {
                    const isSelf = currentUser?.id === u._id;
                    return (
                      <tr key={u._id} className="hover:bg-slate-50/80">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-[#101828]">{u.fullName}</p>
                            {idx === 0 && u.role === 'admin' && (
                              <span className="text-[11px] font-medium text-[#3867FF]">
                                Primary Admin
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u, e.target.value)}
                            className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 disabled:opacity-60"
                          >
                            <option value="owner">Owner</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          {u.businessId?.name || 'Platform Admin'}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusText status={u.status} />
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => toggleUserStatus(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-40 ${
                              u.status === 'active'
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Businesses Table */}
      {tab === 'businesses' && (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Business</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Records</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {businesses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-sm text-slate-500">
                      No matching workspaces found.
                    </td>
                  </tr>
                ) : (
                  businesses.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4 font-medium text-[#101828]">{b.name}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {b.ownerId?.fullName} ({b.ownerId?.email})
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">{b.category}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 whitespace-nowrap">
                        {b.customerCount} cust · {b.orderCount} ord
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-[#101828]">
                        {formatMoney(b.revenue || 0, { fromCode: b.currency || 'USD' })}
                        <span className="block text-[10px] font-normal text-slate-400">
                          Base: {b.currency || 'USD'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={b.plan}
                          onChange={(e) => handlePlanChange(b, e.target.value)}
                          className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-mono uppercase text-slate-700"
                        >
                          <option value="free">FREE</option>
                          <option value="pro">PRO</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={b.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleBusinessStatus(b)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            b.status === 'active'
                              ? 'border-red-200 text-red-700 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {b.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Activity Feed */}
      {tab === 'activity' && (
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {recentActivity.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No platform activity recorded for this filter.
            </p>
          ) : (
            recentActivity.map((act) => (
              <div
                key={act._id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-medium text-[#101828]">{act.action}</p>
                  <p className="text-xs text-slate-500">
                    {act.actorName} {act.details ? `· ${act.details}` : ''} ·{' '}
                    <span className="capitalize">{act.entityType}</span>
                  </p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {new Date(act.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
