import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationsAPI } from '../services/api';

const TYPE_ICON = {
  enrollment: '📋',
  payment:    '💳',
  assignment: '👥',
  attendance: '✅',
  general:    '📢',
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen]           = useState(false);
  const [notifications, setNotif] = useState([]);
  const [unread, setUnread]       = useState(0);
  const [loading, setLoading]     = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const fetchCount = useCallback(async () => {
    try {
      const { data } = await notificationsAPI.count();
      setUnread(data.unread_count);
    } catch { }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.list();
      setNotif(data.notifications);
      setUnread(data.unread_count);
    } catch { } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCount();
    const id = setInterval(fetchCount, 30000);
    return () => clearInterval(id);
  }, [fetchCount]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    if (!open) fetchAll();
    setOpen(o => !o);
  };

  const markRead = async (n) => {
    if (!n.is_read) {
      await notificationsAPI.markRead(n.id);
      setNotif(prev => prev.map(x => x.id === n.id ? { ...x, is_read: true } : x));
      setUnread(u => Math.max(0, u - 1));
    }
    if (n.enrollment_id) {
      setOpen(false);
      navigate('/enrollments');
    }
  };

  const markAll = async () => {
    await notificationsAPI.markAllRead();
    setNotif(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnread(0);
  };

  return (
    <div ref={ref} className="relative">
      {/* Bell button */}
      <button onClick={handleOpen}
        className="relative w-9 h-9 rounded-xl flex items-center justify-center bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/8 hover:border-gray-300 dark:hover:border-white/15 transition-all">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className="text-gray-600 dark:text-white/70">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-11 w-80 rounded-2xl bg-white dark:bg-[#0f1420] border border-gray-200 dark:border-white/10 shadow-2xl shadow-black/20 dark:shadow-black/50 overflow-hidden z-50">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-white/8">
            <div className="font-semibold t-primary text-sm">Notifications</div>
            <div className="flex items-center gap-2">
              {unread > 0 && (
                <button onClick={markAll} className="text-xs text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300 transition-colors">
                  Mark all read
                </button>
              )}
              <span className="px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-500/20 text-primary-700 dark:text-primary-400 text-xs font-bold">
                {unread} new
              </span>
            </div>
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 border-2 border-gray-200 dark:border-white/20 border-t-primary-500 dark:border-t-primary-400 rounded-full animate-spin" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-8 t-muted text-sm">
                <div className="text-2xl mb-2">🔔</div>
                No notifications yet
              </div>
            ) : (
              notifications.map(n => (
                <button key={n.id} onClick={() => markRead(n)}
                  className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-white/5 border-b border-gray-100 dark:border-white/5 transition-colors ${!n.is_read ? 'bg-primary-50 dark:bg-white/3' : ''}`}>
                  <span className="text-lg flex-shrink-0 mt-0.5">{TYPE_ICON[n.type] || '🔔'}</span>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm font-medium leading-snug ${!n.is_read ? 'text-gray-900 dark:text-white' : 't-secondary'}`}>
                      {n.title}
                    </div>
                    <div className="text-xs t-muted mt-0.5 leading-snug line-clamp-2">{n.message}</div>
                    <div className="text-xs t-faint mt-1">{timeAgo(n.created_at)}</div>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-primary-500 dark:bg-primary-400 flex-shrink-0 mt-1.5" />}
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-gray-100 dark:border-white/8">
            <button onClick={() => { setOpen(false); navigate('/enrollments'); }}
              className="w-full text-center text-xs text-primary-600 dark:text-primary-400 hover:text-primary-500 dark:hover:text-primary-300 transition-colors py-1">
              View all enrollments →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
