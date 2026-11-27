import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ArrowRight } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { LoadingTableSkeleton } from '../components/LoadingState';
import { EmptyState } from '../components/EmptyState';

export function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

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
    if (notif.link) navigate(notif.link);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const filtered =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#101828]">Notifications</h2>
          <p className="text-sm text-slate-500">
            Alerts for new orders, completed sales, bookings, overdue invoices, and low stock.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                filter === 'all' ? 'bg-[#101828] text-white' : 'text-slate-600'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                filter === 'unread' ? 'bg-[#101828] text-white' : 'text-slate-600'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-[#101828] hover:bg-slate-50"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#3867FF]" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingTableSkeleton rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications to show"
          description="You are caught up. Operational alerts will appear here automatically as orders, bookings, and stock change."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
          {filtered.map((n) => (
            <div
              key={n._id}
              className={`px-5 py-4 flex items-center justify-between gap-4 ${
                !n.isRead ? 'bg-[#3867FF]/[0.03]' : ''
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <p className="font-display text-sm font-semibold text-[#101828]">{n.title}</p>
                  {!n.isRead && (
                    <span className="text-[11px] font-semibold text-[#3867FF]">Unread</span>
                  )}
                </div>
                <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleMarkRead(n)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3867FF] hover:text-[#2954E0] whitespace-nowrap shrink-0"
              >
                Open
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
