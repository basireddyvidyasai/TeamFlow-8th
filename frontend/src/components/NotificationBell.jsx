import { useState, useEffect, useRef } from 'react';
import { Bell } from 'lucide-react';
import api from '../api';
import { formatRelativeTime } from '../utils/helpers';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unreadCount: 0 });
  const ref = useRef(null);

  const fetchNotifications = async () => {
    try {
      const result = await api.notifications.list();
      setData(result);
    } catch { /* silent */ }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markRead = async (id) => {
    await api.notifications.markRead(id);
    fetchNotifications();
  };

  const markAllRead = async () => {
    await api.notifications.markAllRead();
    fetchNotifications();
  };

  return (
    <div className="notification-bell" ref={ref}>
      <button className="btn btn-ghost btn-icon" onClick={() => setOpen(!open)}>
        <Bell size={20} />
        {data.unreadCount > 0 && (
          <span className="notification-badge">{data.unreadCount > 9 ? '9+' : data.unreadCount}</span>
        )}
      </button>
      {open && (
        <div className="notification-dropdown">
          <div className="card-header">
            <h3>Notifications</h3>
            {data.unreadCount > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
            )}
          </div>
          {data.notifications.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem' }}>No notifications</div>
          ) : (
            data.notifications.map((n) => (
              <div
                key={n._id}
                className={`notification-item ${!n.read ? 'unread' : ''}`}
                onClick={() => markRead(n._id)}
              >
                <div className="notification-item-title">{n.title}</div>
                <div className="notification-item-message">{n.message}</div>
                <div className="notification-item-time">{formatRelativeTime(n.createdAt)}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
