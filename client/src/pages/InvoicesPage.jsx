import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, Download, FileText, Trash2, X } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { downloadInvoicePdf } from '../services/pdfInvoice';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Modal } from '../components/Modal';
import { LoadingTableSkeleton } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { StatusText } from '../components/StatusText';

export function InvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { business } = useAuth();
  const { formatMoney, baseMeta, displayCurrency, convertAmount } = useCurrency();
  const toast = useToast();

  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState('order'); // 'order' | 'custom'

  const [orderId, setOrderId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [items, setItems] = useState([{ description: '', quantity: 1, unitPrice: '' }]);
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/invoices', {
        params: {
          status: statusFilter === 'all' ? '' : statusFilter,
          search: debouncedSearch,
        },
      });
      setInvoices(res.data.invoices || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load invoices.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, toast]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const openCreateModal = async () => {
    try {
      const [ordRes, custRes] = await Promise.all([
        api.get('/orders'),
        api.get('/customers', { params: { limit: 100 } }),
      ]);
      const orderList = ordRes.data.orders || [];
      setOrders(orderList);
      setCustomers(custRes.data.customers || []);
      setMode(orderList.length > 0 ? 'order' : 'custom');
    } catch {
      // handled gracefully
    }
    setOrderId('');
    setCustomerId('');
    setItems([{ description: '', quantity: 1, unitPrice: '' }]);
    setDiscount('0');
    setNotes('');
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
    setSaving(true);
    try {
      if (mode === 'order') {
        if (!orderId) {
          toast.error('Please select an order.');
          setSaving(false);
          return;
        }
        await api.post('/invoices', { orderId, dueDate, notes });
      } else {
        const cleanItems = items.filter((i) => i.description.trim() && Number(i.unitPrice) >= 0);
        if (!customerId || cleanItems.length === 0) {
          toast.error('Select a customer and add at least one line item.');
          setSaving(false);
          return;
        }
        await api.post('/invoices', {
          customerId,
          dueDate,
          items: cleanItems.map((i) => ({
            description: i.description.trim(),
            quantity: Number(i.quantity) || 1,
            unitPrice: Number(i.unitPrice) || 0,
          })),
          discount: Number(discount) || 0,
          notes,
        });
      }
      toast.success('Invoice created.');
      setCreateOpen(false);
      await fetchInvoices();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await api.patch(`/invoices/${id}/status`, { status });
      setInvoices((prev) => prev.map((inv) => (inv._id === id ? res.data.invoice : inv)));
      toast.success(`Invoice marked ${status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/invoices/${id}`);
      toast.success('Invoice deleted.');
      setInvoices((prev) => prev.filter((inv) => inv._id !== id));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Invoices</h2>
          <p className="text-sm text-slate-500">
            Generate invoices from orders, monitor due dates, and export PDFs.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Invoice
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {['all', 'paid', 'unpaid', 'overdue'].map((s) => (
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
      </div>

      {/* Table */}
      {loading ? (
        <LoadingTableSkeleton rows={5} />
      ) : invoices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices found"
          description="Generate an invoice directly from an existing order or create a custom invoice for a client."
          actionLabel="Create Invoice"
          onAction={openCreateModal}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#101828]">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#101828]">{inv.customerName}</p>
                      <p className="text-xs text-slate-500">{inv.customerEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(inv.issueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(inv.dueDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#101828]">
                      {formatMoney(inv.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <StatusText status={inv.status} />
                        <select
                          value={inv.status}
                          onChange={(e) => handleStatusChange(inv._id, e.target.value)}
                          aria-label={`Invoice ${inv.invoiceNumber} payment status`}
                          className="h-7 px-1.5 rounded border border-slate-200 bg-white text-xs text-slate-600"
                        >
                          <option value="paid">Paid</option>
                          <option value="unpaid">Unpaid</option>
                          <option value="overdue">Overdue</option>
                        </select>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            downloadInvoicePdf(inv, business, { displayCurrency, convertAmount });
                            toast.success(`Downloaded ${inv.invoiceNumber}.pdf`);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(inv._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Delete invoice"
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
        </div>
      )}

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Invoice"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('order')}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === 'order' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
              }`}
            >
              From Existing Order
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                mode === 'custom' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
              }`}
            >
              Custom Line Items
            </button>
          </div>

          {mode === 'order' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Order *</label>
              <select
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="">Select order...</option>
                {orders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.orderNumber} — {o.customerName} ({formatMoney(o.totalAmount)})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Customer *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                >
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} ({c.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-slate-700">Line items *</label>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([...items, { description: '', quantity: 1, unitPrice: '' }])
                    }
                    className="text-xs font-semibold text-[#3867FF]"
                  >
                    + Add row
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Item or service description"
                        value={row.description}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].description = e.target.value;
                          setItems(next);
                        }}
                        className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-sm"
                      />
                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].quantity = e.target.value;
                          setItems(next);
                        }}
                        className="w-16 h-9 px-2 rounded-lg border border-slate-200 text-sm font-mono text-center"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        placeholder={`Price (${baseMeta.symbol.trim()})`}
                        value={row.unitPrice}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].unitPrice = e.target.value;
                          setItems(next);
                        }}
                        className="w-24 h-9 px-2.5 rounded-lg border border-slate-200 text-sm font-mono"
                      />
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems(items.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Discount ({baseMeta.symbol.trim()})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-40 h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Due date *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Payment terms or bank info..."
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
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
              {saving ? 'Generating...' : 'Generate Invoice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
