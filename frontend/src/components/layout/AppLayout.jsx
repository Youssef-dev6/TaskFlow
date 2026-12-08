
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Outlet,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Search,
  Bell,
  CalendarDays,
  Menu,
  X,
  LogOut,
  Check,
  CheckCheck,
  Trash2,
  BellRing,
  RefreshCw,
  Settings,
} from "lucide-react";

import RailNav from "./RailNav";
import SideMenu from "./SideMenu";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

export default function AppLayout({ title }) {
  const { user, loading, logout } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  // Mobile menu
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  // Processing states
  const [processingIds, setProcessingIds] = useState(new Set());
  const [markingAll, setMarkingAll] = useState(false);

  // Prevent overlapping API requests
  const fetchingRef = useRef(false);

  const isAdmin = user?.role === "admin";

  // Count unread notifications
  const countUnread = (items) => {
    return items.filter((item) => !item.read_at).length;
  };

  // Load notifications
  const fetchNotifications = useCallback(async (force = false) => {
    if (!user || (fetchingRef.current && !force)) {
      return;
    }

    if (fetchingRef.current) {
      return;
    }

    try {
      fetchingRef.current = true;
      setNotificationsLoading(true);
      setNotificationError("");

      const response = await api.get("/notifications");

      const notificationData = response.data.notifications;

      const result = Array.isArray(notificationData)
        ? notificationData
        : notificationData?.data || [];

      setNotifications(result);

      const serverUnreadCount = response.data.unread_count;

      setUnreadCount(
        serverUnreadCount !== undefined
          ? Number(serverUnreadCount)
          : countUnread(result)
      );
    } catch (error) {
      console.error("Failed to load notifications:", error);

      setNotificationError(
        error.response?.data?.message ||
        "Failed to load notifications. Please try again."
      );
    } finally {
      fetchingRef.current = false;
      setNotificationsLoading(false);
    }
  }, [user]);

  // Initial load + automatic refresh every 15 seconds
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    fetchNotifications();

    const interval = setInterval(() => {
      fetchNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  // Close menus when navigating
  useEffect(() => {
    setMobileMenuOpen(false);
    setNotificationOpen(false);
  }, [location.pathname]);

  // Mark one notification as read
  const handleMarkAsRead = async (notificationId) => {
    const notification = notifications.find(
      (item) => item.id === notificationId
    );

    if (!notification || notification.read_at) {
      return;
    }

    if (processingIds.has(notificationId)) {
      return;
    }

    setProcessingIds((prev) => new Set(prev).add(notificationId));

    try {
      await api.put(`/notifications/${notificationId}/read`);

      setNotifications((prev) => {
        const updated = prev.map((item) =>
          item.id === notificationId
            ? {
                ...item,
                read_at: new Date().toISOString(),
              }
            : item
        );

        setUnreadCount(countUnread(updated));

        return updated;
      });
    } catch (error) {
      console.error("Failed to mark notification as read:", error);

      setNotificationError(
        error.response?.data?.message ||
        "Could not mark notification as read."
      );
    } finally {
      setProcessingIds((prev) => {
        const updated = new Set(prev);
        updated.delete(notificationId);
        return updated;
      });
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = async () => {
    if (markingAll || unreadCount === 0) {
      return;
    }

    try {
      setMarkingAll(true);
      setNotificationError("");

      await api.put("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((notification) => ({
          ...notification,
          read_at: notification.read_at || new Date().toISOString(),
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);

      setNotificationError(
        error.response?.data?.message ||
        "Could not mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  // Delete notification
  const handleDeleteNotification = async (notificationId) => {
    if (processingIds.has(notificationId)) {
      return;
    }

    setProcessingIds((prev) => new Set(prev).add(notificationId));

    try {
      await api.delete(`/notifications/${notificationId}`);

      setNotifications((prev) => {
        const updated = prev.filter(
          (item) => item.id !== notificationId
        );

        setUnreadCount(countUnread(updated));

        return updated;
      });
    } catch (error) {
      console.error("Failed to delete notification:", error);

      setNotificationError(
        error.response?.data?.message ||
        "Could not delete notification."
      );
    } finally {
      setProcessingIds((prev) => {
        const updated = new Set(prev);
        updated.delete(notificationId);
        return updated;
      });
    }
  };

  // Format notification date
  const formatNotificationDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "";
    }

    return parsedDate.toLocaleString();
  };

  // Get notification icon color
  const getNotificationStyle = (type) => {
    switch (type) {
      case "task_assigned":
        return "bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400";

      case "project_added":
        return "bg-green-100 text-green-600 dark:bg-green-500/15 dark:text-green-400";

      default:
        return "bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400";
    }
  };

  // Loading screen
  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f8f9fb] dark:bg-[#14161a]">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Loading...
        </p>
      </div>
    );
  }

  // Redirect unauthenticated users
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="h-dvh overflow-hidden bg-[#f8f9fb] transition-colors dark:bg-[#14161a]">

      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <div className="fixed left-0 top-0 z-40 h-dvh w-[66px]">
          <RailNav />
        </div>
      </div>

      <div className="hidden lg:block">
        <div className="fixed left-[66px] top-0 z-30 h-dvh w-[230px]">
          <SideMenu isAdmin={isAdmin} />
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">

          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <div className="absolute left-0 top-0 flex h-dvh w-[270px] max-w-[85vw] flex-col overflow-hidden bg-white shadow-2xl dark:bg-[#1c1e22]">

            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">

              <span className="text-xl font-bold text-gray-900 dark:text-white">
                TaskFlow<span className="text-violet-600">.</span>
              </span>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="grid h-9 w-9 place-items-center rounded-lg text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
              >
                <X size={21} />
              </button>

            </div>

            <SideMenu isAdmin={isAdmin} isMobile />

            <div className="shrink-0 border-t border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-[#1c1e22]">

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <LogOut size={19} />
                Logout
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className="h-dvh min-w-0 overflow-y-auto overscroll-contain p-4 transition-colors sm:p-6 lg:p-8 md:ml-[66px] lg:ml-[296px]"
      >

        {/* Header */}
        <header className="mb-6 flex min-w-0 items-center justify-between gap-3 sm:mb-8">

          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50 dark:border-gray-700 dark:bg-[#1c1e22] dark:text-gray-200 dark:hover:bg-white/10 md:hidden"
            >
              <Menu size={21} />
            </button>

            <h1 className="min-w-0 truncate text-lg font-bold text-gray-900 dark:text-white sm:text-2xl">
              {title && title !== "Welcome back, admin" ? (
                title
              ) : (
                <>
                  Welcome back, {user.name} {user.last_name} 👋
                </>
              )}
            </h1>

          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-4">

            {/* Search */}
            <button
              type="button"
              aria-label="Search"
              className="hidden h-10 w-10 place-items-center rounded-xl bg-white text-gray-500 transition hover:bg-gray-100 dark:bg-[#1c1e22] dark:text-gray-300 dark:hover:bg-white/10 sm:grid"
            >
              <Search size={19} />
            </button>

            {/* Notification Settings */}
            <button
              type="button"
              aria-label="Notification Settings"
              title="Notification Settings"
              onClick={() => navigate("/settings/notifications")}
              className={`grid h-10 w-10 place-items-center rounded-xl transition ${
                location.pathname === "/settings/notifications"
                  ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                  : "bg-white text-gray-500 hover:bg-gray-100 dark:bg-[#1c1e22] dark:text-gray-300 dark:hover:bg-white/10"
              }`}
            >
              <Settings size={19} />
            </button>

            {/* Notifications */}
            <div className="relative">

              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notificationOpen}
                onClick={() => {
                  const willOpen = !notificationOpen;

                  setNotificationOpen(willOpen);

                  if (willOpen) {
                    fetchNotifications();
                  }
                }}
                className="relative grid h-10 w-10 place-items-center rounded-xl bg-white text-gray-500 transition hover:bg-gray-100 dark:bg-[#1c1e22] dark:text-gray-300 dark:hover:bg-white/10"
              >

                <Bell size={19} />

                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 grid min-h-[19px] min-w-[19px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#f8f9fb] dark:ring-[#14161a]">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}

              </button>

              {/* Notifications Dropdown */}
              {notificationOpen && (
                <>

                  <button
                    type="button"
                    aria-label="Close notifications"
                    onClick={() => setNotificationOpen(false)}
                    className="fixed inset-0 z-40 cursor-default"
                  />

                  <div className="absolute right-0 top-12 z-50 w-[340px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-[#1c1e22] sm:w-[390px]">

                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4 dark:border-gray-800">

                      <div>
                        <h3 className="font-bold text-gray-900 dark:text-white">
                          Notifications
                        </h3>

                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          {unreadCount} unread notifications
                        </p>
                      </div>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          disabled={markingAll}
                          onClick={handleMarkAllAsRead}
                          className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 transition hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-violet-400"
                        >
                          <CheckCheck size={15} />
                          {markingAll ? "Updating..." : "Mark all read"}
                        </button>
                      )}

                    </div>

                    {/* Error */}
                    {notificationError && (
                      <div className="flex items-center justify-between gap-2 border-b border-red-100 bg-red-50 px-4 py-3 dark:border-red-900/40 dark:bg-red-500/10">

                        <p className="text-xs text-red-600 dark:text-red-400">
                          {notificationError}
                        </p>

                        <button
                          type="button"
                          onClick={() => fetchNotifications()}
                          className="shrink-0 text-xs font-bold text-red-600 hover:underline dark:text-red-400"
                        >
                          Retry
                        </button>

                      </div>
                    )}

                    {/* Notification List */}
                    <div className="max-h-[420px] overflow-y-auto">

                      {notificationsLoading && notifications.length === 0 ? (

                        <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                          Loading notifications...
                        </div>

                      ) : notifications.length === 0 ? (

                        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">

                          <BellRing
                            size={30}
                            className="mb-3 text-gray-300 dark:text-gray-600"
                          />

                          <p className="font-semibold text-gray-700 dark:text-gray-200">
                            No notifications yet
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            You're all caught up!
                          </p>

                        </div>

                      ) : (

                        notifications.map((notification) => {

                          const data = notification.data || {};
                          const isUnread = !notification.read_at;
                          const isProcessing = processingIds.has(notification.id);

                          return (
                            <div
                              key={notification.id}
                              className={`flex gap-3 border-b border-gray-100 px-4 py-4 transition dark:border-gray-800 ${
                                isUnread
                                  ? "bg-violet-50/60 dark:bg-violet-500/5"
                                  : "bg-white dark:bg-[#1c1e22]"
                              }`}
                            >

                              {/* Icon */}
                              <div
                                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${getNotificationStyle(data.type)}`}
                              >
                                <BellRing size={17} />
                              </div>

                              {/* Content */}
                              <div className="min-w-0 flex-1">

                                <div className="flex items-start justify-between gap-2">

                                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    {data.title || "Notification"}
                                  </p>

                                  {isUnread && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-600" />
                                  )}

                                </div>

                                <p className="mt-1 break-words text-xs leading-5 text-gray-600 dark:text-gray-300">
                                  {data.message || "You have a new notification."}
                                </p>

                                <p className="mt-2 text-[10px] text-gray-400">
                                  {formatNotificationDate(notification.created_at)}
                                </p>

                                {/* Actions */}
                                <div className="mt-3 flex items-center gap-3">

                                  {isUnread && (
                                    <button
                                      type="button"
                                      disabled={isProcessing}
                                      onClick={() =>
                                        handleMarkAsRead(notification.id)
                                      }
                                      className="flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50 dark:text-violet-400"
                                    >
                                      <Check size={14} />
                                      Mark as read
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() =>
                                      handleDeleteNotification(notification.id)
                                    }
                                    className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-700 disabled:opacity-50"
                                  >
                                    <Trash2 size={13} />
                                    Delete
                                  </button>

                                </div>

                              </div>
                            </div>
                          );
                        })

                      )}

                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 dark:border-gray-800">

                      <span className="text-[11px] text-gray-400">
                        Auto refresh every 15 seconds
                      </span>

                      <button
                        type="button"
                        disabled={notificationsLoading}
                        onClick={() => fetchNotifications()}
                        className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-800 disabled:opacity-50 dark:text-violet-400"
                      >
                        <RefreshCw
                          size={13}
                          className={notificationsLoading ? "animate-spin" : ""}
                        />
                        Refresh
                      </button>

                    </div>

                  </div>
                </>
              )}

            </div>

            {/* Date */}
            <div className="hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm text-gray-500 dark:bg-[#1c1e22] dark:text-gray-300 sm:flex">
              <CalendarDays size={17} />
              <span>{new Date().toLocaleDateString()}</span>
            </div>

            {/* Profile */}
            <button
              type="button"
              onClick={() => navigate("/profile")}
              title="Go to Profile"
              aria-label="Go to Profile"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-100 font-bold text-violet-700 transition hover:bg-violet-200 hover:ring-4 hover:ring-violet-100 dark:bg-violet-500/20 dark:text-violet-300 dark:hover:bg-violet-500/30"
            >
              {user.name?.charAt(0)?.toUpperCase() || "U"}
            </button>

          </div>
        </header>

        {/* Page Content */}
        <div className="min-w-0">
          <Outlet context={{ user, isAdmin }} />
        </div>

      </main>
    </div>
  );
}
