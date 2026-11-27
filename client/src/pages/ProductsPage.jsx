import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Package, Upload, Briefcase } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { StatusText } from '../components/StatusText';
import { LoadingCardsSkeleton } from '../components/LoadingState';

const EMPTY_PRODUCT = {
  type: 'product',
  name: '',
  description: '',
  price: '',
  category: '',
  stockQuantity: '10',
  lowStockThreshold: '5',
  durationMinutes: '60',
  imageUrl: '',
};

export function ProductsPage() {
  const { formatMoney, baseMeta } = useCurrency();
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/products', {
        params: {
          search: debouncedSearch,
          type: typeFilter === 'all' ? '' : typeFilter,
          category: categoryFilter,
          stockStatus: stockFilter === 'all' ? '' : stockFilter,
        },
      });
      setProducts(res.data.products || []);
      setCategories(res.data.categories || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load catalog.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, typeFilter, categoryFilter, stockFilter, toast]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const openCreate = (defaultType = 'product') => {
    setEditing(null);
    setForm({ ...EMPTY_PRODUCT, type: defaultType });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      type: item.type || 'product',
      name: item.name || '',
      description: item.description || '',
      price: String(item.price ?? ''),
      category: item.category || '',
      stockQuantity: String(item.stockQuantity ?? 0),
      lowStockThreshold: String(item.lowStockThreshold ?? 5),
      durationMinutes: String(item.durationMinutes ?? 60),
      imageUrl: item.imageUrl || '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('image', file);
    setUploading(true);
    try {
      const res = await api.post('/uploads', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, imageUrl: res.data.url }));
      toast.success('Image uploaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Image upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.category.trim() || form.price === '' || Number(form.price) < 0) {
      toast.error('Please enter a valid name, category, and non-negative price.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity || 0),
        lowStockThreshold: Number(form.lowStockThreshold || 5),
        durationMinutes: Number(form.durationMinutes || 60),
      };

      if (editing) {
        await api.put(`/products/${editing._id}`, payload);
        toast.success('Catalog item updated.');
      } else {
        await api.post('/products', payload);
        toast.success(`${form.type === 'service' ? 'Service' : 'Product'} added.`);
      }
      setModalOpen(false);
      await fetchProducts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    try {
      await api.delete(`/products/${item._id}`);
      toast.success(`Deleted ${item.name}.`);
      await fetchProducts();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Products & Services</h2>
          <p className="text-sm text-slate-500">
            Manage physical inventory levels, product imagery, and bookable services.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openCreate('service')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white text-sm font-medium text-[#101828] hover:bg-slate-50 whitespace-nowrap"
          >
            <Briefcase className="w-4 h-4 text-slate-500" />
            Add Service
          </button>
          <button
            type="button"
            onClick={() => openCreate('product')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or services..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { id: 'all', label: 'All' },
              { id: 'product', label: 'Products' },
              { id: 'service', label: 'Services' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-white text-[#101828] shadow-sm'
                    : 'text-slate-600 hover:text-[#101828]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All stock states</option>
            <option value="in_stock">In stock</option>
            <option value="low_stock">Low stock</option>
            <option value="out_of_stock">Out of stock</option>
          </select>
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <LoadingCardsSkeleton count={6} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No catalog items yet"
          description="Add physical products with inventory quantities or business services available for booking."
          actionLabel="Add Product"
          onAction={() => openCreate('product')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {products.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-xl border border-slate-200/80 overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-gradient-to-br from-slate-50 to-slate-100">
                    {item.type === 'service' ? (
                      <Briefcase className="w-8 h-8 mb-1.5 text-slate-400" />
                    ) : (
                      <Package className="w-8 h-8 mb-1.5 text-slate-400" />
                    )}
                    <span className="text-xs font-medium text-slate-500">
                      {item.type === 'service' ? 'Service Offering' : item.category}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">
                      {item.type === 'service' ? 'Service' : 'Product'} · {item.category}
                    </p>
                    <h3 className="font-display text-base font-semibold text-[#101828] mt-0.5 truncate">
                      {item.name}
                    </h3>
                  </div>
                  <span className="font-mono tabular-nums text-base font-semibold text-[#101828] shrink-0">
                    {formatMoney(item.price)}
                  </span>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}

                <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <StatusText status={item.stockStatus} />
                    {item.type === 'product' ? (
                      <span className="font-mono text-xs text-slate-500">
                        {item.stockQuantity} units
                      </span>
                    ) : (
                      <span className="font-mono text-xs text-slate-500">
                        {item.durationMinutes} min
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#101828] hover:bg-slate-100"
                      title="Edit item"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Catalog Item' : 'Add Catalog Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'product' })}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                form.type === 'product' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
              }`}
            >
              Physical Product
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, type: 'service' })}
              className={`flex-1 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                form.type === 'service' ? 'bg-white text-[#101828] shadow-sm' : 'text-slate-600'
              }`}
            >
              Bookable Service
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
              <input
                type="text"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Lighting, Consulting"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Price ({baseMeta.symbol.trim()}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#3867FF]"
              />
            </div>

            {form.type === 'product' ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#3867FF]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Low Stock Alert
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#3867FF]"
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="5"
                  value={form.durationMinutes}
                  onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm font-mono focus:outline-none focus:border-[#3867FF]"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#3867FF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Product image</label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-[#101828] hover:bg-slate-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {form.imageUrl && (
                <span className="text-xs text-emerald-700 font-medium truncate max-w-[240px]">
                  Image attached
                </span>
              )}
            </div>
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
              disabled={saving || uploading}
              className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Item'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
