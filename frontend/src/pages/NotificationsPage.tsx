import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import {
  Bell,
  CheckCheck,
  Trash2,
  Filter,
  ShoppingBag,
  Stethoscope,
  FileText,
  Heart,
  Activity,
  MessageSquare,
  AlertCircle,
  Settings,
  ArrowRight,
  Sparkles,
  Volume2,
  VolumeX,
  Mail,
  Smartphone,
} from "lucide-react";
import { useNotifications, NotificationItem } from "../hooks/useNotifications";
import { useAuth } from "../context/AuthContext";

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<"notifications" | "preferences">("notifications");

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    preferences,
    updatePreferences,
  } = useNotifications(selectedCategory === "all" ? undefined : selectedCategory);

  const categories = [
    { id: "all", label: "All Notifications", icon: Bell },
    { id: "order", label: "Orders", icon: ShoppingBag },
    { id: "appointment", label: "Appointments", icon: Stethoscope },
    { id: "prescription", label: "Prescriptions", icon: FileText },
    { id: "adoption", label: "Adoption", icon: Heart },
    { id: "breeding", label: "Breeding", icon: Activity },
    { id: "message", label: "Messages", icon: MessageSquare },
    { id: "system", label: "System", icon: AlertCircle },
  ];

  const filteredNotifications = notifications.filter((notif) =>
    unreadOnly ? !notif.isRead : true
  );

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "order":
        return <ShoppingBag className="w-5 h-5 text-emerald-500" />;
      case "appointment":
      case "consultation":
        return <Stethoscope className="w-5 h-5 text-blue-500" />;
      case "prescription":
        return <FileText className="w-5 h-5 text-purple-500" />;
      case "adoption":
        return <Heart className="w-5 h-5 text-rose-500" />;
      case "breeding":
        return <Activity className="w-5 h-5 text-amber-500" />;
      case "message":
        return <MessageSquare className="w-5 h-5 text-cyan-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatFullDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return dateStr;
    }
  };

  const handleActionClick = async (notif: NotificationItem) => {
    if (!notif.isRead) {
      await markAsRead(notif._id);
    }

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
    }
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
        <Header />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-xl max-w-md text-center border border-gray-100 dark:border-gray-700">
            <Bell className="w-12 h-12 text-[#ED0027] mx-auto mb-4 stroke-[1.5]" />
            <h2 className="text-xl font-extrabold text-gray-900 dark:text-white mb-2">
              Sign In to View Notifications
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
              Stay updated on your pet orders, appointments, prescriptions, and alerts.
            </p>
            <button
              onClick={() => navigate("/login")}
              className="w-full bg-[#ED0027] hover:bg-[#C8001F] text-white font-bold py-3 rounded-xl transition-all shadow-md"
            >
              Go to Login
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-gray-950 text-gray-900 dark:text-white">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title & Stats */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-[#ED0027] dark:text-blue-400 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                Notification Center
              </h1>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 ml-13">
              Manage your real-time alerts, orders, appointments, and preferences.
            </p>
          </div>

          {/* Action Tabs & Buttons */}
          <div className="flex items-center flex-wrap gap-2.5">
            <button
              onClick={() => setActiveView(activeView === "notifications" ? "preferences" : "notifications")}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-gray-700 dark:text-gray-200 shadow-sm"
            >
              <Settings size={15} />
              {activeView === "notifications" ? "Preferences" : "View Alerts"}
            </button>

            {activeView === "notifications" && unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead()}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-blue-50 text-[#ED0027] hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 transition-all"
              >
                <CheckCheck size={15} />
                Mark all read
              </button>
            )}

            {activeView === "notifications" && notifications.length > 0 && (
              <button
                onClick={() => {
                  if (window.confirm("Are you sure you want to clear all notifications?")) {
                    clearAll();
                  }
                }}
                className="flex items-center gap-2 px-3 py-2 text-xs font-bold rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all"
              >
                <Trash2 size={15} />
                Clear all
              </button>
            )}
          </div>
        </div>

        {activeView === "preferences" ? (
          /* Preferences Panel */
          <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 sm:p-8 shadow-sm border border-gray-100 dark:border-gray-800 max-w-3xl mx-auto animate-in fade-in-50">
            <div className="flex items-center gap-3 pb-6 border-b border-gray-100 dark:border-gray-800">
              <Settings className="w-6 h-6 text-[#ED0027]" />
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Notification Preferences</h2>
                <p className="text-xs text-gray-500">Choose how and when ILovePets sends you alerts.</p>
              </div>
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {/* Category Toggles */}
              <div className="py-5 space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">Categories</h3>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white block">Order Updates</span>
                    <span className="text-xs text-gray-500">Confirmation, shipping, tracking, and delivery updates</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.orderNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, orderNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white block">Veterinary Consultations</span>
                    <span className="text-xs text-gray-500">Booking confirmations, cancellations, and slot reschedules</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.appointmentNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, appointmentNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white block">Consultation Reminders</span>
                    <span className="text-xs text-gray-500">24h, 1h, and 15m video consultation meeting alerts</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.meetingReminders !== false}
                    onChange={(e) => updatePreferences({ ...preferences, meetingReminders: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div>
                    <span className="text-sm font-bold text-gray-900 dark:text-white block">Adoption & Breeding Requests</span>
                    <span className="text-xs text-gray-500">Inquiries and match updates for your pet listings</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.adoptionNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, adoptionNotifications: e.target.checked, breedingNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>
              </div>

              {/* Channel Toggles */}
              <div className="py-5 space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">Delivery Channels</h3>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white block">Email Alerts</span>
                      <span className="text-xs text-gray-500">Receive order receipts and important medical notifications</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.emailNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, emailNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-gray-400" />
                    <div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white block">Mobile Push Notifications</span>
                      <span className="text-xs text-gray-500">Instant device alerts via ILovePets mobile app</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.pushNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, pushNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer py-1">
                  <div className="flex items-center gap-3">
                    <Volume2 className="w-5 h-5 text-gray-400" />
                    <div>
                      <span className="text-sm font-bold text-gray-900 dark:text-white block">Sound Alerts</span>
                      <span className="text-xs text-gray-500">Play chime for incoming realtime notifications</span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.soundNotifications !== false}
                    onChange={(e) => updatePreferences({ ...preferences, soundNotifications: e.target.checked })}
                    className="w-5 h-5 accent-[#ED0027] rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>
        ) : (
          /* Main Notifications View */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar Filter Tabs */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white dark:bg-gray-900 rounded-3xl p-4 shadow-sm border border-gray-100 dark:border-gray-800">
                <div className="px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-gray-400">
                  Filter by Category
                </div>

                <div className="space-y-1 mt-1">
                  {categories.map((cat) => {
                    const Icon = cat.icon;
                    const isActive = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                          isActive
                            ? "bg-[#ED0027] text-white shadow-sm"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon size={16} className={isActive ? "text-white" : "text-gray-400"} />
                          <span>{cat.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 px-3">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Unread only ({unreadCount})
                    </span>
                    <input
                      type="checkbox"
                      checked={unreadOnly}
                      onChange={(e) => setUnreadOnly(e.target.checked)}
                      className="w-4 h-4 accent-[#ED0027] rounded cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Notifications Feed */}
            <div className="lg:col-span-3 space-y-3">
              {isLoading ? (
                <div className="bg-white dark:bg-gray-900 rounded-3xl p-12 text-center text-sm text-gray-400 border border-gray-100 dark:border-gray-800">
                  Loading alerts...
                </div>
              ) : filteredNotifications.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 rounded-3xl p-16 text-center border border-gray-100 dark:border-gray-800 flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-[#ED0027]">
                    <Bell className="w-8 h-8 stroke-[1.5]" />
                  </div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    No notifications found
                  </h3>
                  <p className="text-xs text-gray-500 max-w-sm">
                    {unreadOnly
                      ? "You're all caught up! No unread notifications in this category."
                      : "When you place orders, book vet appointments, or receive updates, they'll show up here."}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notif) => (
                  <div
                    key={notif._id}
                    className={`bg-white dark:bg-gray-900 rounded-2xl p-4 sm:p-5 shadow-sm border transition-all hover:shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      !notif.isRead
                        ? "border-blue-200 dark:border-blue-900 bg-blue-50/10 dark:bg-blue-950/10 ring-1 ring-blue-500/10"
                        : "border-gray-100 dark:border-gray-800"
                    }`}
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="p-3 rounded-2xl bg-gray-50 dark:bg-gray-800 shrink-0 mt-0.5 border border-gray-100 dark:border-gray-700">
                        {getCategoryIcon(notif.category)}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">
                            {notif.title}
                          </h4>
                          {!notif.isRead && (
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-100 text-[#ED0027] dark:bg-blue-900/50 dark:text-blue-300">
                              NEW
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
                          {notif.message}
                        </p>

                        <div className="text-[11px] text-gray-400 pt-1 flex items-center gap-2">
                          <span>{formatFullDate(notif.createdAt)}</span>
                          {notif.priority === "urgent" && (
                            <span className="text-red-500 font-bold uppercase text-[10px]">
                              • Urgent
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                      {(notif.referenceType || notif.referenceId) && (
                        <button
                          onClick={() => handleActionClick(notif)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#ED0027] dark:bg-blue-900/30 dark:text-blue-300 text-xs font-bold transition-all flex items-center gap-1"
                        >
                          View Details <ArrowRight size={13} />
                        </button>
                      )}

                      {!notif.isRead && (
                        <button
                          onClick={() => markAsRead(notif._id)}
                          title="Mark as read"
                          className="p-2 text-gray-400 hover:text-[#ED0027] hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
                        >
                          <CheckCheck size={16} />
                        </button>
                      )}

                      <button
                        onClick={() => deleteNotification(notif._id)}
                        title="Delete notification"
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default NotificationsPage;
