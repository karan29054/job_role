import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import api from '../api/axios';
import { formatRelativeTime } from '../utils/format';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // Silently ignore transient fetch failures
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 45000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) fetchNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="position-relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="btn btn-light border-jc position-relative d-inline-flex align-items-center justify-content-center"
        style={{ width: 38, height: 38, borderRadius: 10 }}
        aria-label="Notifications"
      >
        <Bell size={18} className="text-ink" />
        {unreadCount > 0 && (
          <span className="jc-notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="jc-notif-menu">
          <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom border-jc bg-light">
            <span className="fw-bold small text-ink">
              Notifications {unreadCount > 0 && `(${unreadCount})`}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="btn btn-link btn-sm p-0 text-decoration-none fw-semibold d-inline-flex align-items-center gap-1"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div className="text-center py-4 px-3 small text-muted-jc">
                You're all caught up! Status updates will appear here.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkRead(n.id)}
                  className={`jc-notif-item ${!n.is_read ? 'unread cursor-pointer' : ''}`}
                >
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div className="small fw-semibold text-ink">{n.title}</div>
                    <span className="text-muted-jc" style={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                      {formatRelativeTime(n.created_at)}
                    </span>
                  </div>
                  <div className="small text-muted-jc mt-1" style={{ fontSize: '0.82rem' }}>
                    {n.message}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
