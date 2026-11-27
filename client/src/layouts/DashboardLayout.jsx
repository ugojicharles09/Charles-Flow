import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  CalendarClock,
  FileText,
  BarChart3,
  Bell,
  Settings,
  ShieldCheck,
  Search,
  Menu,
  X,
  LogOut,
  ChevronDown,
  CheckCheck,
} from 'lucide-react';
import { CharlexFlowLogo } from '../components/CharlexFlowLogo';
import { CurrencySwitcher } from '../components/CurrencySwitcher';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useDebounce } from '../hooks/useDebounce';
import { api } from '../services/api';

const WORKSPACE_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/products', label: 'Products & Services', icon: Package },
  { to: '/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/bookings', label: 'Bookings', icon: CalendarClock },
  { to: '/invoices', label: 'Invoices', icon: FileText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout() {
  const { user, business, logout } = useAuth();
  const { formatMoney } = useCurrency();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 220);
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const isAdminOnly = user?.role === 'admin' && !business;

  const fetchNotifications = async () => {
    if (!business) return;
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [location.pathname, business?.id]);

  useEffect(() => {
    setMobileNavOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!business || debouncedSearch.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    let active = true;
    api
      .get('/notifications/search', { params: { q: debouncedSearch.trim() } })
      .then((res) => {
        if (active) {
          setSearchResults(res.data);
          setSearchOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [debouncedSearch, business]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/notifications/${notif._id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const currentNavItem = WORKSPACE_NAV.find((n) => location.pathname.startsWith(n.to));
  const pageTitle = location.pathname.startsWith('/admin')
    ? 'Platform Administration'
    : currentNavItem?.label || 'Workspace';

  const navItems = isAdminOnly
    ? [{ to: '/admin', label: 'Admin Console', icon: ShieldCheck }]
    : user?.role === 'admin'
    ? [...WORKSPACE_NAV, { to: '/admin', label: 'Platform Admin', icon: ShieldCheck }]
    : WORKSPACE_NAV;

  const hasSearchHits =
    searchResults &&
    (searchResults.customers.length > 0 ||
      searchResults.products.length > 0 ||
      searchResults.orders.length > 0 ||
      searchResults.invoices.length > 0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-[#101828]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#101828] text-slate-300 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center border-b border-slate-800/80">
          <NavLink to={isAdminOnly ? '/admin' : '/dashboard'} className="focus-visible:outline-none">
            <CharlexFlowLogo variant="light" size="md" />
          </NavLink>
        </div>

        {business && (
          <div className="px-4 py-3.5 border-b border-slate-800/70">
            <div className="flex items-center gap-2.5">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={business.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover bg-slate-800 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#3867FF]/20 text-[#86A4FF] font-display font-semibold text-xs flex items-center justify-center shrink-0">
                  {business.name?.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{business.name}</p>
                <p className="text-xs text-slate-400 truncate">
                  {business.category} · {business.plan === 'pro' ? 'Pro' : 'Free'}
                </p>
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#3867FF] text-white'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.to === '/notifications' && unreadCount > 0 && (
                  <span className="ml-auto font-mono text-[11px] bg-white/15 text-white px-1.5 py-0.5 rounded">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101828]/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#101828] text-slate-200 flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <CharlexFlowLogo variant="light" size="sm" />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#3867FF] text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold text-[#101828] truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Global Workspace Search */}
            {business && (
              <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onFocus={() => {
                    if (searchResults) setSearchOpen(true);
                  }}
                  placeholder="Search customers, orders, items..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/70 text-sm text-[#101828] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#3867FF] focus:ring-2 focus:ring-[#3867FF]/15 transition-colors"
                />

                {searchOpen && debouncedSearch.trim().length >= 2 && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-slate-200 shadow-xl py-2 z-40">
                    {!hasSearchHits ? (
                      <p className="px-4 py-3 text-xs text-slate-500">
                        No matching records for "{debouncedSearch}"
                      </p>
                    ) : (
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {searchResults.customers.length > 0 && (
                          <div className="px-3 py-2">
                            <p className="px-1 text-[11px] font-semibold text-slate-400 mb-1">
                              Customers
                            </p>
                            {searchResults.customers.map((c) => (
                              <button
                                key={c._id}
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  navigate(`/customers?highlight=${c._id}`);
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between items-center"
                              >
                                <span className="font-medium text-slate-900 truncate">{c.fullName}</span>
                                <span className="text-slate-400 truncate ml-2">{c.email}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.orders.length > 0 && (
                          <div className="px-3 py-2">
                            <p className="px-1 text-[11px] font-semibold text-slate-400 mb-1">
                              Orders
                            </p>
                            {searchResults.orders.map((o) => (
                              <button
                                key={o._id}
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  navigate('/orders');
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between items-center"
                              >
                                <span className="font-mono font-medium text-slate-900">
                                  {o.orderNumber}
                                </span>
                                <span className="text-slate-500 truncate ml-2">
                                  {o.customerName}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.products.length > 0 && (
                          <div className="px-3 py-2">
                            <p className="px-1 text-[11px] font-semibold text-slate-400 mb-1">
                              Catalog
                            </p>
                            {searchResults.products.map((p) => (
                              <button
                                key={p._id}
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  navigate('/products');
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between items-center"
                              >
                                <span className="font-medium text-slate-900 truncate">{p.name}</span>
                                <span className="font-mono text-slate-500">{formatMoney(p.price)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {searchResults.invoices.length > 0 && (
                          <div className="px-3 py-2">
                            <p className="px-1 text-[11px] font-semibold text-slate-400 mb-1">
                              Invoices
                            </p>
                            {searchResults.invoices.map((inv) => (
                              <button
                                key={inv._id}
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  navigate('/invoices');
                                }}
                                className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-50 text-xs flex justify-between items-center"
                              >
                                <span className="font-mono font-medium text-slate-900">
                                  {inv.invoiceNumber}
                                </span>
                                <span className="text-slate-500 truncate ml-2">
                                  {inv.customerName}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <CurrencySwitcher compact showWorkspaceSave={!isAdminOnly} />

            {/* Notifications Dropdown */}
            {business && (
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#101828] hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3867FF]"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#3867FF] text-white font-mono text-[10px] font-semibold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl border border-slate-200 shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#101828]">
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-500">
                          No notifications yet. Activity alerts will appear here.
                        </p>
                      ) : (
                        notifications.slice(0, 6).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              !n.isRead ? 'bg-[#3867FF]/[0.03]' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#101828]">{n.title}</p>
                              {!n.isRead && (
                                <span className="text-[11px] font-medium text-[#3867FF] shrink-0">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                    <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate('/notifications');
                        }}
                        className="text-xs font-medium text-[#3867FF] hover:text-[#2954E0]"
                      >
                        View notification history
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 h-9 pl-2 pr-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3867FF]"
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-md object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-md bg-[#101828] text-white text-[11px] font-semibold flex items-center justify-center">
                    {user?.fullName?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-medium text-[#101828] max-w-[120px] truncate">
                  {user?.fullName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-40">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-[#101828] truncate">{user?.fullName}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                  {business && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/settings');
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      Workspace settings
                    </button>
                  )}
                  {user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/admin');
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                      Platform admin
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
