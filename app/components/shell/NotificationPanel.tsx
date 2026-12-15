"use client";

import { useState, useEffect } from "react";
import {
  X,
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Users,
  BookOpen,
  MessageSquare,
  Award,
  Calendar,
  Megaphone,
  FileText,
} from "lucide-react";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onCountChange?: (count: number) => void;
}

export function NotificationPanel({
  isOpen,
  onClose,
  onCountChange,
}: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  useEffect(() => {
    const unreadCount = notifications.filter((n) => !n.read).length;
    onCountChange?.(unreadCount);
  }, [notifications, onCountChange]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/notifications?limit=50");
      if (res.ok) {
        const data = await res.json();
        // API returns: { success, data: { data: [...], pagination, unreadCount } }
        const apiData = data.data;
        setNotifications(
          Array.isArray(apiData?.data) ? apiData.data : Array.isArray(apiData) ? apiData : []
        );
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds: [id] }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "ENROLLMENT_CONFIRMED":
      case "COHORT_ASSIGNED":
        return <Users className="h-4 w-4 text-blue-500" />;
      case "COURSE_COMPLETED":
      case "MODULE_COMPLETED":
        return <BookOpen className="h-4 w-4 text-green-500" />;
      case "SUBMISSION_GRADED":
      case "FEEDBACK_RECEIVED":
        return <MessageSquare className="h-4 w-4 text-amber-500" />;
      case "CERTIFICATE_ISSUED":
        return <Award className="h-4 w-4 text-purple-500" />;
      case "ANNOUNCEMENT_POSTED":
        return <Megaphone className="h-4 w-4 text-orange-500" />;
      case "assignment":
        return <FileText className="h-4 w-4 text-blue-500" />;
      case "session":
        return <Calendar className="h-4 w-4 text-purple-500" />;
      default:
        return <Bell className="h-4 w-4 text-stone-500" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />

      {/* Panel */}
      <div className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col border-l border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4 dark:border-stone-800">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-stone-700 dark:text-stone-300" />
            <h2 className="text-lg font-semibold text-stone-900 dark:text-white">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-blue-600 px-2 text-xs font-medium text-white">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
              >
                <CheckCheck className="h-4 w-4" />
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-2 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-5 w-5 text-stone-500" />
            </button>
          </div>
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="space-y-1 p-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-lg bg-stone-100 dark:bg-stone-800"
                />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6">
              <Bell className="h-12 w-12 text-stone-300 dark:text-stone-600" />
              <h3 className="mt-4 font-medium text-stone-900 dark:text-white">
                No notifications
              </h3>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                You&apos;re all caught up!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`group relative px-6 py-4 transition-colors ${
                    notification.read
                      ? "bg-white dark:bg-stone-900"
                      : "bg-blue-50/50 dark:bg-blue-950/20"
                  }`}
                >
                  <div className="flex gap-3">
                    <div className="mt-0.5 flex-shrink-0">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm ${
                            notification.read
                              ? "font-normal text-stone-700 dark:text-stone-300"
                              : "font-medium text-stone-900 dark:text-white"
                          }`}
                        >
                          {notification.title}
                        </p>
                        {!notification.read && (
                          <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-blue-500" />
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400 line-clamp-2">
                        {notification.message}
                      </p>
                      <p className="mt-1 text-xs text-stone-400">
                        {formatTimeAgo(notification.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Actions (visible on hover) */}
                  <div className="absolute right-4 top-4 hidden items-center gap-1 group-hover:flex">
                    {!notification.read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notification.id);
                        }}
                        className="rounded p-1 hover:bg-stone-200 dark:hover:bg-stone-700"
                        title="Mark as read"
                      >
                        <Check className="h-3.5 w-3.5 text-stone-500" />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notification.id);
                      }}
                      className="rounded p-1 hover:bg-red-100 dark:hover:bg-red-900/30"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
