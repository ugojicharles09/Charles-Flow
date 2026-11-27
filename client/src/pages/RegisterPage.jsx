import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { CharlexFlowLogo } from '../components/CharlexFlowLogo';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useToast } from '../context/ToastContext';
import { api, extractErrorMessage } from '../services/api';

const BUSINESS_CATEGORIES = [
  'Retail & E-Commerce',
  'Consulting & Agency',
  'Health & Wellness',
  'Food & Beverage',
  'Home & Field Services',
  'Creative & Design Studio',
  'Technology & Software',
  'Other',
];

export function RegisterPage() {
  const { register } = useAuth();
  const { currencies, displayCurrency } = useCurrency();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    businessName: '',
    businessCategory: BUSINESS_CATEGORIES[0],
    currency: displayCurrency || 'NGN',
  });
  const [adminExists, setAdminExists] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/admin-status')
      .then((res) => setAdminExists(Boolean(res.data?.adminExists)))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.businessName.trim() ||
      !form.businessCategory
    ) {
      setError('Please complete all required fields.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        businessName: form.businessName.trim(),
        businessCategory: form.businessCategory,
        currency: form.currency,
      });
      if (data?.user?.role === 'admin') {
        toast.success('Workspace and Platform Admin Dashboard are ready.');
      } else {
        toast.success('Your business workspace is ready.');
      }
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to create workspace.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block">
          <CharlexFlowLogo variant="dark" size="lg" />
        </Link>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[#101828]">
          Create your business workspace
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Set up your isolated Charlex Flow account in under a minute.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          {!adminExists && (
            <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-slate-700">
              <ShieldCheck className="w-4 h-4 text-[#3867FF] shrink-0 mt-0.5" />
              <span>
                As the first registered account, your profile will automatically include access to
                the <strong>Platform Admin Dashboard</strong>.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Jordan Blake"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Work email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jordan@atelierco.com"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Password <span className="text-slate-400 font-normal">(8+ characters)</span>
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Create a strong password"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Business name
              </label>
              <input
                type="text"
                required
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                placeholder="Atelier Goods & Co."
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Business category
              </label>
              <select
                value={form.businessCategory}
                onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Primary business currency
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-[#101828] focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Creating workspace...' : 'Create Workspace'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#3867FF] hover:text-[#2954E0]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
