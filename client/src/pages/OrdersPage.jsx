import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, Search, Eye, FileText, Trash2, ShoppingCart, X } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Modal } from '../components/Modal';
import { LoadingTableSkeleton } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';
import { StatusText } from '../components/StatusText';

export function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { formatMoney, baseMeta } = useCurrency();
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [saving, setSaving] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ productId: '', quantity: 1 }]);
  const [discount, setDiscount] = useState('0');
  const [initialStatus, setInitialStatus] = useState('pending');
  const [notes, setNotes] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/orders', {
        params: {
          search: debouncedSearch,
          status: statusFilter === 'all' ? '' : statusFilter,
        },
      });
      setOrders(res.data.orders || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load orders.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  const loadFormDependencies = useCallback(async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        api.get('/customers', { params: { limit: 100 } }),
        api.get('/products'),
      ]);
      setCustomers(custRes.data.customers || []);
      setCatalog(prodRes.data.products || []);
    } catch {
      // handled when modal opens
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({});
    }
  }, [searchParams]);

  const openCreateModal = async () => {
    await loadFormDependencies();
    setCustomerId('');
    setOrderItems([{ productId: '', quantity: 1 }]);
    setDiscount('0');
    setInitialStatus('pending');
    setNotes('');
    setCreateOpen(true);
  };

  const catalogMap = new Map(catalog.map((p) => [p._id, p]));

  const subtotal = orderItems.reduce((sum, row) => {
    const prod = catalogMap.get(row.productId);
    if (!prod) return sum;
    return sum + prod.price * Math.max(1, Number(row.quantity) || 1);
  }, 0);
  const discountNum = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const totalAmount = Math.max(0, subtotal - discountNum);

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    const validItems = orderItems.filter((r) => r.productId && Number(r.quantity) > 0);
    if (!customerId || validItems.length === 0) {
      toast.error('Select a customer and at least one product or service.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/orders', {
        customerId,
        items: validItems.map((r) => ({
          productId: r.productId,
          quantity: Number(r.quantity),
        })),
        discount: discountNum,
        status: initialStatus,
        notes,
      });
      toast.success('Order created.');
      setCreateOpen(false);
      await fetchOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const res = await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(`Order ${res.data.order.orderNumber} marked ${nextStatus}.`);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.data.order : o)));
      if (selectedOrder?._id === orderId) setSelectedOrder(res.data.order);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleGenerateInvoice = async (order) => {
    try {
      await api.post('/invoices', { orderId: order._id });
      toast.success(`Invoice generated for ${order.orderNumber}.`);
      navigate('/invoices');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteOrder = async (order) => {
    try {
      await api.delete(`/orders/${order._id}`);
      toast.success(`Deleted ${order.orderNumber}.`);
      if (selectedOrder?._id === order._id) setSelectedOrder(null);
      await fetchOrders();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Orders</h2>
          <p className="text-sm text-slate-500">
            Process multi-item orders, apply discounts, and keep product stock synced automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create Order
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order # or customer..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start md:self-auto">
          {['all', 'pending', 'processing', 'completed', 'cancelled'].map((s) => (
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

      {/* Orders Table */}
      {loading ? (
        <LoadingTableSkeleton rows={5} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description="Create an order by selecting a customer and one or more products or services from your catalog."
          actionLabel="Create Order"
          onAction={openCreateModal}
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#101828]">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#101828]">
                      {order.customerName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {order.items?.length || 0} item{order.items?.length === 1 ? '' : 's'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#101828]">
                      {formatMoney(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        aria-label={`Order ${order.orderNumber} status`}
                        className="h-8 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#3867FF]"
                      >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#3867FF] hover:bg-slate-100"
                          title="View order details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGenerateInvoice(order)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#101828] hover:bg-slate-100"
                          title="Generate invoice"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Delete order"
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

      {/* Create Order Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Order"
        subtitle="Totals and stock adjustments are calculated automatically."
        maxWidth="max-w-2xl"
      >
        {customers.length === 0 || catalog.length === 0 ? (
          <div className="py-4 text-sm text-slate-600 space-y-3">
            <p>
              You need at least one customer and one product/service in your workspace before
              creating an order.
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
                  Add a Customer
                </button>
              )}
              {catalog.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCreateOpen(false);
                    navigate('/products');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#101828] text-white text-xs font-semibold"
                >
                  Add Products
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateOrder} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Customer *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#3867FF]"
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
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Initial status
                </label>
                <select
                  value={initialStatus}
                  onChange={(e) => setInitialStatus(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-[#3867FF]"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="completed">Completed (deduct stock immediately)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-700">Order items *</label>
                <button
                  type="button"
                  onClick={() => setOrderItems([...orderItems, { productId: '', quantity: 1 }])}
                  className="text-xs font-semibold text-[#3867FF] hover:text-[#2954E0]"
                >
                  + Add line item
                </button>
              </div>

              <div className="space-y-2.5">
                {orderItems.map((row, idx) => {
                  const selectedProd = catalogMap.get(row.productId);
                  return (
                    <div key={idx} className="flex items-center gap-2.5">
                      <select
                        required
                        value={row.productId}
                        onChange={(e) => {
                          const next = [...orderItems];
                          next[idx].productId = e.target.value;
                          setOrderItems(next);
                        }}
                        className="flex-1 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
                      >
                        <option value="">Select product or service...</option>
                        {catalog.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name} — {formatMoney(p.price)}
                            {p.type === 'product' ? ` (${p.stockQuantity} in stock)` : ' (Service)'}
                          </option>
                        ))}
                      </select>

                      <input
                        type="number"
                        min="1"
                        value={row.quantity}
                        onChange={(e) => {
                          const next = [...orderItems];
                          next[idx].quantity = e.target.value;
                          setOrderItems(next);
                        }}
                        className="w-20 h-10 px-2.5 rounded-lg border border-slate-200 text-sm font-mono text-center"
                      />

                      <span className="w-28 text-right font-mono tabular-nums text-sm text-slate-700">
                        {formatMoney((selectedProd?.price || 0) * Math.max(1, Number(row.quantity) || 1))}
                      </span>

                      {orderItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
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
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono"
                />
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-1 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">-{formatMoney(discountNum)}</span>
                </div>
                <div className="flex justify-between font-semibold text-[#101828] pt-1 border-t border-slate-200">
                  <span>Total</span>
                  <span className="font-mono tabular-nums text-[#3867FF]">
                    {formatMoney(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Order notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery or fulfillment notes..."
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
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
                className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] disabled:opacity-60"
              >
                {saving ? 'Creating...' : 'Create Order'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderNumber || ''}`}
        subtitle={selectedOrder ? `Customer: ${selectedOrder.customerName}` : ''}
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <StatusText status={selectedOrder.status} />
              <span className="text-xs text-slate-500">
                Stock deducted: {selectedOrder.stockDeducted ? 'Yes' : 'No'}
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
              {selectedOrder.items.map((item, idx) => (
                <div key={idx} className="px-4 py-2.5 flex justify-between items-center">
                  <div>
                    <p className="font-medium text-[#101828]">{item.name}</p>
                    <p className="text-xs text-slate-500 font-mono">
                      {item.quantity} × {formatMoney(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-mono font-medium text-[#101828]">
                    {formatMoney(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 rounded-lg p-3.5 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-mono">{formatMoney(selectedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Discount</span>
                <span className="font-mono">-{formatMoney(selectedOrder.discount)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#101828] pt-1 border-t border-slate-200">
                <span>Total Amount</span>
                <span className="font-mono">{formatMoney(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => handleGenerateInvoice(selectedOrder)}
                className="px-4 py-2 rounded-lg bg-[#101828] text-white text-xs font-semibold hover:bg-[#1D2939]"
              >
                Generate Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
