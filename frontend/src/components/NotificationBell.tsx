import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  ShoppingBag,
  Stethoscope,
  Heart,
  Activity,
  MessageSquare,
  AlertCircle,
  FileText,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { useNotifications, NotificationItem } from "../hooks/useNotifications";
import { useAuth } from "../context/AuthContext";

export const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "unread">("all");
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isAuthenticated) return null;

  const filteredNotifications = notifications.filter((item) =>
    activeTab === "unread" ? !item.isRead : true
  );

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "order":
        return <ShoppingBag size={16} className="text-emerald-500" />;
      case "appointment":
      case "consultation":
        return <Stethoscope size={16} className="text-blue-500" />;
      case "prescription":
        return <FileText size={16} className="text-purple-500" />;
      case "adoption":
        return <Heart size={16} className="text-rose-500" />;
      case "breeding":
        return <Activity size={16} className="text-amber-500" />;
      case "message":
        return <MessageSquare size={16} className="text-cyan-500" />;
      default:
        return <AlertCircle size={16} className="text-gray-500" />;
    }
  };

  const formatTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffSecs = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffSecs < 60) return "Just now";
      const diffMins = Math.floor(diffSecs / 60);
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString();
    } catch {
      return "";
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }
    setIsOpen(false);

    // Deep link navigation
    if (notif.category === "order" || notif.referenceType === "Order") {
      navigate("/myorders");
    } else if (
      notif.category === "appointment" ||
      notif.category === "consultation" ||
      notif.referenceType === "Appointment"
    ) {
      if (notif.type === "MEETING_REMINDER" && notif.referenceId) {
        navigate(`/video-consultation/${notif.referenceId}`);
      } else {
        navigate("/my-appointments");
      }
    } else if (notif.category === "prescription") {
      navigate("/my-appointments");
    } else if (notif.category === "adoption") {
      navigate("/adoption-marketplace");
    } else if (notif.category === "breeding") {
      navigate("/breeding-match");
    } else {
      navigate("/notifications");
    }
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-[#ED0027] transition-colors rounded-full hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 focus:outline-none"
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ED0027] px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-gray-900 animate-pulse">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-white dark:bg-gray-900 shadow-2xl border border-gray-100 dark:border-gray-800 z-50 overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-850">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-gray-900 dark:text-white">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-blue-100 text-[#ED0027] dark:bg-blue-900/40 dark:text-blue-300">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead()}
                className="text-xs font-semibold text-[#ED0027] hover:text-[#C8001F] dark:text-blue-400 flex items-center gap-1 transition-colors"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          {/* Filter Tabs */}
          <div className="flex px-4 pt-2 border-b border-gray-100 dark:border-gray-800 gap-4 text-xs font-bold text-gray-500">
            <button
              onClick={() => setActiveTab("all")}
              className={`pb-2 transition-colors relative ${
                activeTab === "all" ? "text-[#ED0027] dark:text-blue-400" : "hover:text-gray-900 dark:hover:text-gray-300"
              }`}
            >
              All
              {activeTab === "all" && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#ED0027] rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab("unread")}
              className={`pb-2 transition-colors relative ${
                activeTab === "unread" ? "text-[#ED0027] dark:text-blue-400" : "hover:text-gray-900 dark:hover:text-gray-300"
              }`}
            >
              Unread ({unreadCount})
              {activeTab === "unread" && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#ED0027] rounded-full" />
              )}
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 dark:divide-gray-800/60">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-gray-400">Loading notifications...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center space-y-2">
                <Bell size={28} className="text-gray-300 dark:text-gray-600 stroke-[1.5]" />
                <p className="text-xs font-semibold text-gray-500">No notifications to show</p>
              </div>
            ) : (
              filteredNotifications.slice(0, 6).map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-blue-50/40 dark:hover:bg-gray-800/60 ${
                    !notif.isRead ? "bg-blue-50/20 dark:bg-blue-950/20" : ""
                  }`}
                >
                  <div className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 shrink-0 mt-0.5">
                    {getCategoryIcon(notif.category)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {notif.title}
                      </h4>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap">
                        {formatTime(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-0.5 line-clamp-2 leading-relaxed">
                      {notif.message}
                    </p>
                  </div>

                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#ED0027] shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer View All Link */}
          <div className="p-3 bg-gray-50/80 dark:bg-gray-850 border-t border-gray-100 dark:border-gray-800 text-center">
            <button
              onClick={() => {
                setIsOpen(false);
                navigate("/notifications");
              }}
              className="text-xs font-extrabold text-[#ED0027] hover:text-[#C8001F] dark:text-blue-400 inline-flex items-center gap-1.5 transition-colors"
            >
              View all in Notification Center <ExternalLink size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
