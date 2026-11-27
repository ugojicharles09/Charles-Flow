import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Eye, Users, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Modal } from '../components/Modal';
import { LoadingTableSkeleton } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { StatusText } from '../components/StatusText';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  segment: 'new',
  notes: '',
};

export function CustomersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { formatMoney } = useCurrency();
  const toast = useToast();

  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [segment, setSegment] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [detailCustomer, setDetailCustomer] = useState(null);
  const [detailHistory, setDetailHistory] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers', {
        params: {
          search: debouncedSearch,
          segment: segment === 'all' ? '' : segment,
          page,
          limit: 8,
        },
      });
      setCustomers(res.data.customers || []);
      setPagination(res.data.pagination || { total: 0, page: 1, limit: 8, totalPages: 1 });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load customers.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, segment, page, toast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
    const highlightId = searchParams.get('highlight');
    if (highlightId) {
      openDetail(highlightId);
      setSearchParams({});
    }
  }, [searchParams]);

  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setForm({
      fullName: customer.fullName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      segment: customer.segment || 'new',
      notes: customer.notes || '',
    });
    setModalOpen(true);
  };

  const openDetail = async (id) => {
    setDetailLoading(true);
    setDetailCustomer({ _id: id });
    try {
      const res = await api.get(`/customers/${id}`);
      setDetailCustomer(res.data.customer);
      setDetailHistory(res.data.history);
    } catch (err) {
      toast.error(extractErrorMessage(err));
      setDetailCustomer(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      toast.error('Full name and email are required.');
      return;
    }
    setSaving(true);
    try {
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer._id}`, form);
        toast.success('Customer updated.');
      } else {
        await api.post('/customers', form);
        toast.success('Customer added.');
      }
      setModalOpen(false);
      await fetchCustomers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (customer) => {
    try {
      await api.delete(`/customers/${customer._id}`);
      toast.success(`Removed ${customer.fullName}.`);
      if (detailCustomer?._id === customer._id) setDetailCustomer(null);
      await fetchCustomers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Customers</h2>
          <p className="text-sm text-slate-500">
            Manage client contact records, notes, and transaction history.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, or phone..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'new', label: 'New' },
            { id: 'regular', label: 'Regular' },
            { id: 'vip', label: 'VIP' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSegment(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                segment === tab.id
                  ? 'bg-white text-[#101828] shadow-sm'
                  : 'text-slate-600 hover:text-[#101828]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Table */}
      {loading ? (
        <LoadingTableSkeleton rows={6} />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description={
            search || segment !== 'all'
              ? 'Try clearing your search or segment filter to view all customers.'
              : 'Add your first customer to start creating orders, bookings, and invoices.'
          }
          actionLabel="Add Customer"
          onAction={openCreateModal}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Segment</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#101828]">{c.fullName}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs whitespace-nowrap">
                      {c.phone || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 capitalize">{c.segment}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {c.orderCount || 0}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#101828]">
                      {formatMoney(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(c.registeredAt || c.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(c._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#3867FF] hover:bg-slate-100"
                          title="View customer history"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#101828] hover:bg-slate-100"
                          title="Edit customer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Delete customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing page <strong className="text-[#101828]">{pagination.page}</strong> of{' '}
              <strong className="text-[#101828]">{pagination.totalPages}</strong> ({pagination.total}{' '}
              customers)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-50"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCustomer ? 'Edit Customer' : 'Add Customer'}
        subtitle="Customer records remain private to your business workspace."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full name *</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Segment</label>
              <select
                value={form.segment}
                onChange={(e) => setForm({ ...form, segment: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#3867FF]"
              >
                <option value="new">New</option>
                <option value="regular">Regular</option>
                <option value="vip">VIP</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Customer notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              placeholder="Preferences, billing instructions, or key context..."
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingCustomer ? 'Save Changes' : 'Create Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Details & History Modal */}
      <Modal
        open={Boolean(detailCustomer)}
        onClose={() => {
          setDetailCustomer(null);
          setDetailHistory(null);
        }}
        title={detailCustomer?.fullName || 'Customer Profile'}
        subtitle={detailCustomer?.email}
        maxWidth="max-w-2xl"
      >
        {detailLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading customer history...</p>
        ) : (
          detailCustomer && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200/70">
                <div>
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="font-medium text-[#101828] mt-0.5">
                    {detailCustomer.phone || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Address</p>
                  <p className="font-medium text-[#101828] mt-0.5">
                    {detailCustomer.address || 'Not provided'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">Notes</p>
                  <p className="text-slate-700 mt-0.5">
                    {detailCustomer.notes || 'No notes recorded.'}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-[#101828] mb-2">
                  Order History ({detailHistory?.orders?.length || 0})
                </h4>
                {!detailHistory?.orders?.length ? (
                  <p className="text-xs text-slate-500">No orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {detailHistory.orders.map((o) => (
                      <div key={o._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-mono font-semibold text-[#101828]">
                            {o.orderNumber}
                          </span>
                          <span className="text-slate-400 ml-2">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-medium">{formatMoney(o.totalAmount)}</span>
                          <StatusText status={o.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-[#101828] mb-2">
                  Bookings & Invoices
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="font-semibold text-slate-700 mb-1.5">
                      Bookings ({detailHistory?.bookings?.length || 0})
                    </p>
                    {!detailHistory?.bookings?.length ? (
                      <p className="text-slate-400">None scheduled</p>
                    ) : (
                      detailHistory.bookings.map((b) => (
                        <div key={b._id} className="py-1 flex justify-between">
                          <span className="truncate">{b.serviceName}</span>
                          <span className="text-slate-500 shrink-0 ml-2">{b.appointmentDate}</span>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="border border-slate-200 rounded-lg p-3">
                    <p className="font-semibold text-slate-700 mb-1.5">
                      Invoices ({detailHistory?.invoices?.length || 0})
                    </p>
                    {!detailHistory?.invoices?.length ? (
                      <p className="text-slate-400">No invoices issued</p>
                    ) : (
                      detailHistory.invoices.map((inv) => (
                        <div key={inv._id} className="py-1 flex justify-between">
                          <span className="font-mono">{inv.invoiceNumber}</span>
                          <StatusText status={inv.status} />
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
