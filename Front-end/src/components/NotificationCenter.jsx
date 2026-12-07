import { memo, useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, Flag, Package, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import * as reuseService from "../services/reuseService.js";
import { formatDate } from "../utils/formatters.js";

const NotificationCenter = memo(function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const result = await reuseService.listNotifications();
      if (!Array.isArray(result.notifications) || !Number.isInteger(result.unreadCount)) {
        throw new Error("The server returned invalid notification data.");
      }
      setNotifications(result.notifications);
      setUnreadCount(result.unreadCount);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Notifications are unavailable right now.");
      toast.error(requestError.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(loadNotifications, 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  const refreshNotifications = useCallback(() => {
    setLoading(true);
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = useCallback(async (notification) => {
    try {
      const updated = await reuseService.markNotificationRead(notification._id);
      if (!updated?._id || !updated.readAt) {
        throw new Error("The server returned an invalid notification response.");
      }
      setNotifications((current) =>
        current.map((entry) =>
          entry._id === updated._id ? { ...entry, readAt: updated.readAt } : entry,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      return true;
    } catch (requestError) {
      toast.error(requestError.message || "Could not mark this notification as read.");
      return false;
    }
  }, []);

  const handleNotificationClick = useCallback(async (notification) => {
    if (!notification.readAt && !(await markAsRead(notification))) {
      return;
    }
    setIsOpen(false);
  }, [markAsRead]);

  const markAllAsRead = useCallback(async () => {
    try {
      await reuseService.markAllNotificationsRead();
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((notification) => ({ ...notification, readAt })));
      setUnreadCount(0);
      toast.success("You’re all caught up.");
    } catch (requestError) {
      toast.error(requestError.message || "Could not update notifications.");
    }
  }, []);
  const togglePanel = useCallback(() => {
    const shouldOpen = !isOpen;
    setIsOpen(shouldOpen);
    if (shouldOpen) {
      refreshNotifications();
    }
  }, [isOpen, refreshNotifications]);

  return (
    <div className="notification-center">
      <button
        className="icon-button notification-toggle"
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        aria-controls="notification-panel"
        onClick={togglePanel}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>
      {isOpen && (
        <section className="notification-panel" id="notification-panel" aria-label="Notifications">
          <header className="notification-panel__header">
            <div><strong>Notifications</strong><span>Collection, partner, and issue updates</span></div>
            <button
              className="text-button"
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={15} /> Mark all read
            </button>
          </header>
          {loading && notifications.length === 0 ? (
            <p className="notification-panel__message">Loading notifications…</p>
          ) : error ? (
            <div className="notification-panel__message" role="alert">
              <p>{error}</p>
              <button className="text-button" type="button" onClick={refreshNotifications}>Try again</button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="notification-panel__message">
              <Bell size={20} />
              <strong>You’re all caught up.</strong>
              <span>Updates will appear here as your reuse circle grows.</span>
            </div>
          ) : (
            <div className="notification-list">
              {notifications.map((notification) => {
                const Icon = notification.type === "complaint_update"
                  ? Flag
                  : ["collection_update", "donation_request"].includes(notification.type)
                    ? Package
                    : ShieldCheck;
                return (
                  <button
                    className={`notification-item${notification.readAt ? "" : " notification-item--unread"}`}
                    key={notification._id}
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <span className="notification-item__icon"><Icon size={17} /></span>
                    <span className="notification-item__content">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>{formatDate(notification.createdAt)}</small>
                    </span>
                    {!notification.readAt && <span className="notification-item__dot" aria-label="Unread" />}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
});

export default NotificationCenter;
