import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, CalendarClock, Trash2, Clock } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { LoadingTableSkeleton } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { StatusText } from '../components/StatusText';

export function BookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { formatMoney } = useCurrency();
  const toast = useToast();

  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' | 'list'
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    customerId: '',
    serviceId: '',
    appointmentDate: new Date().toISOString().slice(0, 10),
    appointmentTime: '10:00',
    notes: '',
  });

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings', {
        params: { status: statusFilter === 'all' ? '' : statusFilter },
      });
      setBookings(res.data.bookings || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const openCreateModal = async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        api.get('/customers', { params: { limit: 100 } }),
        api.get('/products', { params: { type: 'service' } }),
      ]);
      setCustomers(custRes.data.customers || []);
      setServices(prodRes.data.products || []);
    } catch {
      // handled below
    }
    setCreateOpen(true);
  };

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
  }, [searchParams]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.customerId || !form.serviceId || !form.appointmentDate || !form.appointmentTime) {
      toast.error('Please select customer, service, date, and time.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/bookings', form);
      toast.success('Appointment scheduled.');
      setCreateOpen(false);
      await fetchBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.patch(`/bookings/${id}/status`, { status });
      setBookings((prev) => prev.map((b) => (b._id === id ? res.data.booking : b)));
      toast.success(`Booking marked ${status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/bookings/${id}`);
      toast.success('Booking removed.');
      setBookings((prev) => prev.filter((b) => b._id !== id));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  // Group bookings by date for Calendar-style schedule view
  const groupedByDate = bookings.reduce((acc, b) => {
    if (!acc[b.appointmentDate]) acc[b.appointmentDate] = [];
    acc[b.appointmentDate].push(b);
    return acc;
  }, {});
  const sortedDates = Object.keys(groupedByDate).sort();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Bookings</h2>
          <p className="text-sm text-slate-500">
            Schedule client appointments, track confirmations, and manage service sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Booking
        </button>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-white text-[#101828] shadow-sm'
                  : 'text-slate-600 hover:text-[#101828]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'calendar' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
            }`}
          >
            Schedule View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'list' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
            }`}
          >
            Table View
          </button>
        </div>
      </div>

      {/* Bookings Content */}
      {loading ? (
        <LoadingTableSkeleton rows={4} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No bookings scheduled"
          description="Schedule an appointment by selecting a customer, service offering, date, and time."
          actionLabel="Add Booking"
          onAction={openCreateModal}
        />
      ) : viewMode === 'calendar' ? (
        <div className="space-y-4">
          {sortedDates.map((dateStr) => {
            const dt = new Date(`${dateStr}T00:00:00`);
            const heading = dt.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
            return (
              <div
                key={dateStr}
                className="bg-white rounded-xl border border-slate-200/80 overflow-hidden"
              >
                <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                  <span className="font-display text-sm font-semibold text-[#101828]">
                    {heading}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    {groupedByDate[dateStr].length} session
                    {groupedByDate[dateStr].length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {groupedByDate[dateStr].map((b) => (
                    <div
                      key={b._id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-4">
                        <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-[#101828] font-mono text-xs font-semibold flex items-center gap-1.5 shrink-0">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {b.appointmentTime}
                        </div>
                        <div>
                          <p className="font-medium text-sm text-[#101828]">{b.serviceName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {b.customerName} · {b.durationMinutes} min · {formatMoney(b.servicePrice)}
                          </p>
                          {b.notes && <p className="text-xs text-slate-400 mt-1">{b.notes}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 self-end sm:self-center">
                        <select
                          value={b.status}
                          onChange={(e) => handleStatusChange(b._id, e.target.value)}
                          className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDelete(b._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Delete booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4 text-right">Fee</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 font-mono text-xs text-[#101828] whitespace-nowrap">
                      {b.appointmentDate} · {b.appointmentTime}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#101828]">{b.customerName}</td>
                    <td className="py-3.5 px-4 text-slate-600">{b.serviceName}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {formatMoney(b.servicePrice)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={b.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <select
                        value={b.status}
                        onChange={(e) => handleStatusChange(b._id, e.target.value)}
                        className="h-8 px-2 rounded-md border border-slate-200 bg-white text-xs mr-2"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(b._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Booking Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Appointment"
      >
        {customers.length === 0 || services.length === 0 ? (
          <div className="py-4 text-sm text-slate-600 space-y-3">
            <p>
              To create a booking, ensure you have at least one customer and one catalog item
              marked as a <strong>Service</strong>.
            </p>
            <div className="flex gap-3">
              {customers.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    navigate('/customers?new=1');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-xs font-semibold"
                >
                  Add Customer
                </button>
              )}
              {services.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    navigate('/products');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#101828] text-white text-xs font-semibold"
                >
                  Add Service
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer *</label>
              <select
                required
                value={form.customerId}
                onChange={(e) => setForm({ ...form, customerId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="">Select customer...</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Service *</label>
              <select
                required
                value={form.serviceId}
                onChange={(e) => setForm({ ...form, serviceId: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="">Select service...</option>
                {services.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} — {formatMoney(s.price)} ({s.durationMinutes} min)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={form.appointmentDate}
                  onChange={(e) => setForm({ ...form, appointmentDate: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Time *</label>
                <input
                  type="time"
                  required
                  value={form.appointmentTime}
                  onChange={(e) => setForm({ ...form, appointmentTime: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Preparation details or location notes..."
                className="w-full p-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0]"
              >
                {saving ? 'Scheduling...' : 'Create Booking'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
