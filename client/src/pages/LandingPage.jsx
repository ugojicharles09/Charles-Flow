import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Users,
  Package,
  ShoppingCart,
  CalendarClock,
  FileText,
  BarChart3,
  Check,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { CharlexFlowLogo } from '../components/CharlexFlowLogo';
import { CurrencySwitcher } from '../components/CurrencySwitcher';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';

const FAQS = [
  {
    q: 'How is my business data kept separate from other companies?',
    a: 'Every registered user receives an isolated business workspace backed by strict server-side ownership checks. Customers, inventory, orders, bookings, and invoices are scoped to your workspace identifier on every API request.',
  },
  {
    q: 'Does Charlex Flow automatically update product inventory?',
    a: 'Yes. Stock quantities are verified and deducted atomically when an order moves to Completed, preventing duplicate deductions or overselling.',
  },
  {
    q: 'Can I manage both physical products and bookable services?',
    a: 'Yes. Your catalog supports both physical products with stock thresholds and service offerings with appointment durations that connect directly to your booking schedule.',
  },
  {
    q: 'How does PDF invoicing work?',
    a: 'You can generate an invoice directly from any order or create one manually, track Paid, Unpaid, and Overdue statuses, and download a formatted PDF copy in one click.',
  },
];

export function LandingPage() {
  const { user, demoLogin } = useAuth();
  const { formatMoney } = useCurrency();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleTryDemo = async () => {
    setDemoLoading(true);
    try {
      await demoLogin();
      navigate('/dashboard');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#101828]">
      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <CharlexFlowLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-[#101828] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#101828] transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#pricing"
              className="hover:text-[#101828] transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="hover:text-[#101828] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="px-4 py-2 rounded-lg bg-[#101828] text-white text-sm font-medium hover:bg-[#1D2939] transition-colors whitespace-nowrap shrink-0"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 hover:text-[#101828] transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-[#3867FF] text-white text-sm font-medium hover:bg-[#2954E0] transition-colors whitespace-nowrap shrink-0"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700"
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-700"
            >
              Pricing
            </a>
            <div className="pt-2 flex items-center gap-3">
              <Link
                to="/login"
                className="flex-1 text-center py-2 rounded-lg border border-slate-200 text-sm font-medium text-[#101828]"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center py-2 rounded-lg bg-[#3867FF] text-white text-sm font-medium"
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="pt-14 pb-20 sm:pt-20 sm:pb-24 border-b border-slate-200/80 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-sm font-medium text-[#3867FF] mb-3">
              Your Business. One Smooth Flow.
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[#101828] leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)', textWrap: 'balance' }}
            >
              Run Your Business. Without the Chaos.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Manage customers, orders, bookings and business operations from one simple platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#3867FF] text-white text-sm font-semibold hover:bg-[#2954E0] transition-colors whitespace-nowrap"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-slate-200 bg-white text-[#101828] text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Explore Features
              </a>
              <button
                type="button"
                onClick={handleTryDemo}
                disabled={demoLoading}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-medium text-slate-600 hover:text-[#101828] transition-colors whitespace-nowrap"
              >
                {demoLoading ? 'Opening demo...' : 'Try live demo workspace'}
              </button>
            </div>
          </div>

          {/* Interactive-style SaaS Dashboard Preview */}
          <div className="mt-14 rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-[0_24px_60px_-15px_rgba(16,24,40,0.12)] overflow-hidden">
            <div className="h-10 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
              </div>
              <span className="font-mono text-xs text-slate-400 hidden sm:inline">
                app.charlexflow.com/dashboard
              </span>
              <div className="flex items-center gap-2.5">
                <span className="text-xs text-slate-400 hidden sm:inline">Northwind Studio</span>
                <CurrencySwitcher compact showWorkspaceSave={false} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Preview Sidebar */}
              <div className="hidden lg:block lg:col-span-3 bg-[#101828] text-slate-300 p-5 space-y-5">
                <CharlexFlowLogo variant="light" size="sm" />
                <div className="space-y-1 text-xs font-medium">
                  <div className="px-3 py-2 rounded-lg bg-[#3867FF] text-white flex items-center gap-2.5">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Dashboard
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 flex items-center gap-2.5">
                    <Users className="w-3.5 h-3.5" />
                    Customers
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 flex items-center gap-2.5">
                    <Package className="w-3.5 h-3.5" />
                    Products & Services
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 flex items-center gap-2.5">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Orders
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 flex items-center gap-2.5">
                    <CalendarClock className="w-3.5 h-3.5" />
                    Bookings
                  </div>
                  <div className="px-3 py-2 rounded-lg text-slate-400 flex items-center gap-2.5">
                    <FileText className="w-3.5 h-3.5" />
                    Invoices
                  </div>
                </div>
              </div>

              {/* Preview Workspace */}
              <div className="lg:col-span-9 p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                    <p className="text-xs text-slate-500">Monthly Revenue</p>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#101828] mt-1">
                      {formatMoney(18420, { fromCode: 'USD' })}
                    </p>
                    <p className="text-xs text-emerald-700 mt-1">34 completed orders</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                    <p className="text-xs text-slate-500">Active Customers</p>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#101828] mt-1">
                      142
                    </p>
                    <p className="text-xs text-slate-500 mt-1">18 added this month</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                    <p className="text-xs text-slate-500">Upcoming Bookings</p>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#101828] mt-1">
                      9
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Next: Today 14:00</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/80 p-4">
                    <p className="text-xs text-slate-500">Outstanding Invoices</p>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#101828] mt-1">
                      {formatMoney(2195, { fromCode: 'USD' })}
                    </p>
                    <p className="text-xs text-amber-700 mt-1">3 awaiting payment</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 bg-white rounded-xl border border-slate-200/80 p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="font-display text-sm font-semibold text-[#101828]">
                          Revenue Flow
                        </p>
                        <p className="text-xs text-slate-500">Completed orders across 6 months</p>
                      </div>
                      <span className="font-mono text-xs text-[#3867FF] font-medium">
                        +24.6% vs prior
                      </span>
                    </div>
                    <div className="h-36 flex items-end gap-2.5 pt-2">
                      {[42, 56, 48, 72, 84, 96].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                          <div
                            className={`w-full rounded-t-md ${
                              i === 5 ? 'bg-[#3867FF]' : 'bg-slate-200'
                            }`}
                            style={{ height: `${h}%` }}
                          />
                          <span className="font-mono text-[10px] text-slate-400">
                            {['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'][i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-5 bg-white rounded-xl border border-slate-200/80 p-4">
                    <p className="font-display text-sm font-semibold text-[#101828] mb-3">
                      Recent Orders
                    </p>
                    <div className="divide-y divide-slate-100 text-xs">
                      <div className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-[#101828]">Clara Vance</p>
                          <p className="font-mono text-slate-400">ORD-1042</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-medium text-[#101828]">
                            {formatMoney(1400, { fromCode: 'USD' })}
                          </p>
                          <p className="text-emerald-700">Completed</p>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-[#101828]">Daniel Okafor</p>
                          <p className="font-mono text-slate-400">ORD-1043</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-medium text-[#101828]">
                            {formatMoney(725, { fromCode: 'USD' })}
                          </p>
                          <p className="text-blue-700">Processing</p>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-[#101828]">Hannah Lindqvist</p>
                          <p className="font-mono text-slate-400">ORD-1044</p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono font-medium text-[#101828]">
                            {formatMoney(490, { fromCode: 'USD' })}
                          </p>
                          <p className="text-amber-700">Pending</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Features Bento Grid */}
      <section id="features" className="py-20 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#3867FF]">Platform Capabilities</p>
            <h2
              className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#101828]"
              style={{ textWrap: 'balance' }}
            >
              Every daily operation connected in one workspace
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Stop copying customer details between spreadsheets, invoicing tools, and scheduling
              apps. Charlex Flow keeps every record synchronized automatically.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-6 gap-5">
            <div className="md:col-span-3 bg-white rounded-xl border border-slate-200/80 p-6">
              <div className="w-10 h-10 rounded-lg bg-[#101828] text-white flex items-center justify-center mb-4">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#101828]">
                Customer Directory & History
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Store contact details, segmentation notes, and view every customer&apos;s complete
                order, appointment, and invoice timeline in one profile.
              </p>
            </div>

            <div className="md:col-span-3 bg-white rounded-xl border border-slate-200/80 p-6">
              <div className="w-10 h-10 rounded-lg bg-[#3867FF] text-white flex items-center justify-center mb-4">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-[#101828]">
                Order Processing & Inventory Sync
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Create multi-item orders with automatic subtotals and discounts. Completing an order
                safely deducts product stock once and alerts you when inventory runs low.
              </p>
            </div>

            <div className="md:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#101828] flex items-center justify-center mb-4">
                <Package className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#101828]">
                Products & Services Catalog
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Track physical stock status (In stock, Low stock, Out of stock) alongside bookable
                business services and pricing.
              </p>
            </div>

            <div className="md:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#101828] flex items-center justify-center mb-4">
                <CalendarClock className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#101828]">
                Appointment Bookings
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Schedule client appointments, link service durations, and manage Pending,
                Confirmed, Completed, or Cancelled sessions.
              </p>
            </div>

            <div className="md:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#101828] flex items-center justify-center mb-4">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#101828]">
                PDF Invoices & Overdue Alerts
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Convert orders into numbered invoices in one click, monitor payment statuses, and
                download clean client-ready PDF documents.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits & How It Works */}
      <section id="how-it-works" className="py-20 sm:py-24 bg-white border-y border-slate-200/80">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#3867FF]">How It Works</p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[#101828]"
              style={{ textWrap: 'balance' }}
            >
              From signup to full operational clarity in minutes
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Built for founders, studios, local retailers, and consultants who want reliable
              structure without enterprise bloat.
            </p>
            <div className="mt-6 space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                <span>Eliminate disconnected spreadsheets and duplicate data entry</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                <span>Real-time revenue, order, and booking metrics calculated from live records</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                <span>Automatic low-stock and overdue-invoice notifications</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-slate-200 border border-slate-200 rounded-xl bg-[#F8FAFC]">
            <div className="p-6">
              <p className="font-mono text-xs font-medium text-[#3867FF]">01. Workspace Setup</p>
              <h3 className="font-display text-lg font-semibold text-[#101828] mt-1">
                Create your dedicated business workspace
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Register with your business name and category. Your workspace is isolated and ready
                immediately with customizable branding and currency settings.
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs font-medium text-[#3867FF]">02. Catalog & Customers</p>
              <h3 className="font-display text-lg font-semibold text-[#101828] mt-1">
                Add your products, services, and client roster
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Upload product photos, configure stock thresholds, define bookable service
                durations, and organize customer records with searchable notes.
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs font-medium text-[#3867FF]">
                03. Orders, Invoices & Growth
              </p>
              <h3 className="font-display text-lg font-semibold text-[#101828] mt-1">
                Track revenue, bookings, and cash flow in real time
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Fulfill orders, schedule client sessions, generate downloadable PDF invoices, and
                review interactive performance reports by date range.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-sm font-medium text-[#3867FF]">Simple Pricing</p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#101828]">
              Start free, upgrade as your operations expand
            </h2>
            <p className="mt-3 text-slate-600">
              Transparent plans designed for solo operators and growing teams.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <span className="text-xs font-medium text-slate-500">View prices in:</span>
              <CurrencySwitcher showWorkspaceSave={false} />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Free Plan */}
            <div className="bg-white rounded-xl border border-slate-200 p-7 flex flex-col">
              <div>
                <p className="text-sm font-medium text-slate-500">For solo founders & early teams</p>
                <h3 className="font-display text-2xl font-bold text-[#101828] mt-1">Free Plan</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-mono tabular-nums text-4xl font-bold text-[#101828]">
                    {formatMoney(0, { fromCode: 'USD', decimals: 0 })}
                  </span>
                  <span className="text-sm text-slate-500">/ month</span>
                </div>
              </div>

              <ul className="mt-7 space-y-3 text-sm text-slate-600 flex-1">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#101828] shrink-0" />
                  <span>One business workspace</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#101828] shrink-0" />
                  <span>Basic customer management</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#101828] shrink-0" />
                  <span>Basic order management</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#101828] shrink-0" />
                  <span>Limited invoices & PDF export</span>
                </li>
              </ul>

              <Link
                to="/register?plan=free"
                className="mt-8 w-full py-2.5 px-4 rounded-lg border border-slate-300 text-center text-sm font-semibold text-[#101828] hover:bg-slate-50 transition-colors"
              >
                Start Free Workspace
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="bg-[#101828] text-white rounded-xl border border-[#101828] p-7 flex flex-col">
              <div>
                <p className="text-sm font-medium text-[#86A4FF]">For scaling operations</p>
                <h3 className="font-display text-2xl font-bold mt-1">Pro Plan</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-mono tabular-nums text-4xl font-bold">
                    {formatMoney(29, { fromCode: 'USD', decimals: 0 })}
                  </span>
                  <span className="text-sm text-slate-400">/ month</span>
                </div>
              </div>

              <ul className="mt-7 space-y-3 text-sm text-slate-300 flex-1">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                  <span>Advanced revenue & customer analytics</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                  <span>Expanded business records & history</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                  <span>Custom date-range performance reporting</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-[#3867FF] shrink-0" />
                  <span>Workspace branding & logo customization</span>
                </li>
              </ul>

              <Link
                to="/register?plan=pro"
                className="mt-8 w-full py-2.5 px-4 rounded-lg bg-[#3867FF] text-center text-sm font-semibold text-white hover:bg-[#2954E0] transition-colors"
              >
                Get Started with Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 sm:py-24 bg-white border-t border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#101828] text-center">
            Frequently asked questions
          </h2>
          <div className="mt-10 divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <span className="font-display text-sm sm:text-base font-semibold text-[#101828]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#101828] text-slate-400 py-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <CharlexFlowLogo variant="light" size="md" />
            <p className="text-sm text-slate-400 mt-2">Your Business. One Smooth Flow.</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
            <Link to="/login" className="hover:text-white transition-colors">
              Login
            </Link>
            <Link to="/register" className="hover:text-white transition-colors">
              Get Started
            </Link>
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-8 pt-6 border-t border-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
          <span>© {new Date().getFullYear()} Charlex Flow. All rights reserved.</span>
          <span>All-in-one business operations platform</span>
        </div>
      </footer>
    </div>
  );
}
