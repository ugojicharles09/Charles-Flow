import { useState } from 'react';
import { Upload } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';

const CATEGORIES = [
  'Retail & E-Commerce',
  'Consulting & Agency',
  'Health & Wellness',
  'Food & Beverage',
  'Home & Field Services',
  'Creative & Design Studio',
  'Technology & Software',
  'Other',
];

export function SettingsPage() {
  const { user, business, setUser, setBusiness } = useAuth();
  const { currencies, setDisplayCurrency } = useCurrency();
  const toast = useToast();

  const [bizForm, setBizForm] = useState({
    name: business?.name || '',
    category: business?.category || CATEGORIES[0],
    email: business?.email || '',
    phone: business?.phone || '',
    address: business?.address || '',
    logoUrl: business?.logoUrl || '',
    plan: business?.plan || 'free',
    currency: business?.currency || 'USD',
  });
  const [savingBiz, setSavingBiz] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [acctForm, setAcctForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
  });
  const [savingAcct, setSavingAcct] = useState(false);

  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploadingLogo(true);
    try {
      const res = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBizForm((prev) => ({ ...prev, logoUrl: res.data.url }));
      toast.success('Logo uploaded.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveBusiness = async (e) => {
    e.preventDefault();
    setSavingBiz(true);
    try {
      const res = await api.put('/business', bizForm);
      setBusiness(res.data.business);
      if (res.data?.business?.currency) {
        setDisplayCurrency(res.data.business.currency);
      }
      toast.success('Business settings updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingBiz(false);
    }
  };

  const handleSaveAccount = async (e) => {
    e.preventDefault();
    setSavingAcct(true);
    try {
      const res = await api.put('/auth/profile', acctForm);
      setUser(res.data.user);
      toast.success('Account profile saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingAcct(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    setSavingPass(true);
    try {
      await api.put('/auth/password', passForm);
      setPassForm({ currentPassword: '', newPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-xl font-bold text-[#101828]">Settings</h2>
        <p className="text-sm text-slate-500">
          Configure your business workspace details, branding, and account credentials.
        </p>
      </div>

      {/* Business Settings */}
      {business && (
        <form
          onSubmit={handleSaveBusiness}
          className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-5"
        >
          <div className="border-b border-slate-100 pb-4">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Business Settings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Displayed across your workspace header and downloadable PDF invoices.
            </p>
          </div>

          <div className="flex items-center gap-4">
            {bizForm.logoUrl ? (
              <img
                src={bizForm.logoUrl}
                alt={bizForm.name}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#101828] text-white font-display font-bold text-lg flex items-center justify-center">
                {bizForm.name?.slice(0, 2).toUpperCase() || 'CF'}
              </div>
            )}
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-[#101828] hover:bg-slate-100 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploadingLogo ? 'Uploading...' : 'Upload Business Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business name *
              </label>
              <input
                type="text"
                required
                value={bizForm.name}
                onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business category *
              </label>
              <select
                value={bizForm.category}
                onChange={(e) => setBizForm({ ...bizForm, category: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business email
              </label>
              <input
                type="email"
                value={bizForm.email}
                onChange={(e) => setBizForm({ ...bizForm, email: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business phone
              </label>
              <input
                type="text"
                value={bizForm.phone}
                onChange={(e) => setBizForm({ ...bizForm, phone: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Business address
              </label>
              <input
                type="text"
                value={bizForm.address}
                onChange={(e) => setBizForm({ ...bizForm, address: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Workspace Plan
              </label>
              <select
                value={bizForm.plan}
                onChange={(e) => setBizForm({ ...bizForm, plan: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="free">Free Plan</option>
                <option value="pro">Pro Plan</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Workspace Default Currency
              </label>
              <select
                value={bizForm.currency}
                onChange={(e) => setBizForm({ ...bizForm, currency: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingBiz || uploadingLogo}
              className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] disabled:opacity-60"
            >
              {savingBiz ? 'Saving...' : 'Save Business Settings'}
            </button>
          </div>
        </form>
      )}

      {/* Account Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveAccount}
          className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Account Profile
            </h3>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full name *</label>
            <input
              type="text"
              required
              value={acctForm.fullName}
              onChange={(e) => setAcctForm({ ...acctForm, fullName: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              required
              value={acctForm.email}
              onChange={(e) => setAcctForm({ ...acctForm, email: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingAcct}
              className="px-4 py-2 rounded-lg bg-[#101828] text-white text-sm font-semibold hover:bg-[#1D2939] disabled:opacity-60"
            >
              {savingAcct ? 'Saving...' : 'Update Profile'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-xl border border-slate-200/80 p-6 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-semibold text-[#101828]">
              Change Password
            </h3>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Current password
            </label>
            <input
              type="password"
              required
              value={passForm.currentPassword}
              onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              New password (8+ chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={passForm.newPassword}
              onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingPass}
              className="px-4 py-2 rounded-lg bg-[#101828] text-white text-sm font-semibold hover:bg-[#1D2939] disabled:opacity-60"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
