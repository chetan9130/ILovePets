import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  Package,
  PackageOpen,
  MapPin,
  Phone,
  CheckCircle2,
  CheckCircle,
  Briefcase,
  AlertCircle,
  Loader2,
  PackageCheck,
  Store,
  DollarSign,
  User,
  Power,
  ChevronRight,
  Search,
  RefreshCw,
  Sparkles,
  TrendingUp,
  IndianRupee,
  RotateCcw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface Order {
  _id: string;
  vendorId: {
    _id: string;
    name: string;
    shopName: string;
    email: string;
    mobile: string;
  };
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
  };
  items: {
    productId: string;
    name: string;
    price: number;
    qty: number;
  }[];
  totalAmount: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
}

const DeliveryDashboard: React.FC = () => {
  const { toast } = useToast();
  const [partner, setPartner] = useState<any>(null);

  // Tabs: "overview" | "available" | "active" | "returns" | "history"
  const [activeTab, setActiveTab] = useState<"overview" | "available" | "active" | "returns" | "history">("overview");

  // Delivery data states
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [myShipments, setMyShipments] = useState<Order[]>([]);
  const [returnPickups, setReturnPickups] = useState<any[]>([]);
  const [tableSearch, setTableSearch] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("delivery");
      if (stored) {
        setPartner(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadAvailableDeliveries = async () => {
    try {
      const res = await axios.get("/orders/available-delivery");
      setAvailableOrders(res.data || []);
    } catch (err) {
      console.error("Failed to load available deliveries", err);
    }
  };

  const loadMyShipments = async () => {
    if (!partner?._id) return;
    try {
      const [shipmentsRes, returnsRes] = await Promise.all([
        axios.get(`/orders/agent/${partner._id}`).catch(() => ({ data: [] })),
        axios.get(`/delivery/returns/assigned/${partner._id}`).catch(() => ({ data: { returns: [] } })),
      ]);
      setMyShipments(shipmentsRes.data || []);
      setReturnPickups(returnsRes.data?.returns || []);
    } catch (err) {
      console.error("Failed to load my shipments", err);
    }
  };

  const loadAllData = async () => {
    try {
      setRefreshing(true);
      await Promise.all([loadAvailableDeliveries(), loadMyShipments()]);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (partner) {
      loadAllData();
    }
  }, [partner]);

  // Handle Mark Return as Picked Up
  const handleMarkReturnPickedUp = async (returnId: string) => {
    try {
      await axios.patch(`/delivery/returns/${returnId}/picked-up`, { agentId: partner?._id });
      toast({ title: "📦 Return Picked Up Successfully", description: "In transit to vendor / hub." });
      loadMyShipments();
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to mark as picked up", variant: "destructive" });
    }
  };

  // Handle Mark Return as Delivered to Facility
  const handleMarkReturnReceived = async (returnId: string) => {
    try {
      await axios.patch(`/delivery/returns/${returnId}/received`, { agentId: partner?._id });
      toast({ title: "🏢 Returned Item Handed Over", description: "Facility verification confirmed." });
      loadMyShipments();
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to mark received", variant: "destructive" });
    }
  };

  // Accept a pickup
  const handleAcceptDelivery = async (orderId: string) => {
    if (!partner?._id) return;
    try {
      await axios.put(`/orders/${orderId}/accept-delivery`, { agentId: partner._id });
      toast({
        title: "Pickup Shipment Accepted 📦",
        description: "Assigned successfully. Please pick it up from the store.",
      });
      loadAvailableDeliveries();
      loadMyShipments();
    } catch (err: any) {
      toast({
        title: "Failed to accept delivery",
        description: err.response?.data?.error || "Acceptance failed",
        variant: "destructive",
      });
    }
  };

  // Update order status (Mark Out for Delivery or Delivered)
  const handleUpdateStatus = async (orderId: string, status: string) => {
    try {
      await axios.put(`/orders/${orderId}`, { status });
      toast({
        title: `Status Updated 🎉`,
        description: `Order marked as ${status === "shipped" ? "Out for Delivery" : "Delivered"}.`,
      });
      loadMyShipments();
    } catch (err: any) {
      toast({
        title: "Failed to update status",
        description: err.response?.data?.error || "Status update failed",
        variant: "destructive",
      });
    }
  };

  // Search Filter
  const filterList = (list: any[], searchFields: string[]) => {
    if (!tableSearch) return list;
    const q = tableSearch.toLowerCase();
    return list.filter((item) =>
      searchFields.some((f) => {
        const val = f.split(".").reduce((o, i) => (o ? o[i] : null), item);
        return val ? String(val).toLowerCase().includes(q) : false;
      })
    );
  };

  // Stats
  const activeShipments = myShipments.filter((s) => s.status !== "delivered" && s.status !== "cancelled");
  const completedShipments = myShipments.filter((s) => s.status === "delivered");
  const totalEarnings = completedShipments.length * 40;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-500/20">
      <Helmet>
        <title>Delivery Hub | ILovePets Logistics</title>
      </Helmet>

      {/* ========================================================= */}
      {/* SIDEBAR NAVIGATION */}
      {/* ========================================================= */}
      <aside className="w-72 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0 sticky top-0 h-screen z-30 transition-all">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-600 p-0.5 shadow-lg shadow-teal-500/20 flex items-center justify-center">
                <Truck size={22} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight font-sora text-slate-900 dark:text-white">
                    {partner?.name || "Delivery Partner"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded-md bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 border border-teal-200/60 dark:border-teal-800/60">
                    Logistics Fleet
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick System Health Pill */}
          <div className="px-3.5 py-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Fleet Online
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Node :3001</span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Logistics Desk
            </p>

            <button
              onClick={() => {
                setActiveTab("overview");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Truck size={18} />
                <span>Overview</span>
              </div>
              {activeTab === "overview" && <ChevronRight size={14} className="opacity-80" />}
            </button>

            <button
              onClick={() => {
                setActiveTab("available");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "available"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <PackageOpen size={18} />
                <span>Available Jobs</span>
              </div>
              {availableOrders.length > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "available"
                      ? "bg-white text-teal-800"
                      : "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                  }`}
                >
                  {availableOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("active");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "active"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Package size={18} />
                <span>Active Shipments</span>
              </div>
              {activeShipments.length > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "active"
                      ? "bg-white text-teal-800"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {activeShipments.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("returns");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "returns"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <RotateCcw size={18} />
                <span>Return Pickups</span>
              </div>
              {returnPickups.length > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "returns"
                      ? "bg-white text-teal-800"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {returnPickups.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("history");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "history"
                  ? "bg-gradient-to-r from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <PackageCheck size={18} />
                <span>Dropoff History</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{completedShipments.length}</span>
            </button>
          </nav>
        </div>

        {/* Footer Profile & Exit */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              {partner?.name ? partner.name.slice(0, 2).toUpperCase() : "DP"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">
                {partner?.name || "Rider Partner"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{partner?.phone || partner?.email}</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("delivery");
              window.location.href = "/login";
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl transition text-xs font-bold border border-rose-200/60 dark:border-rose-900/30"
          >
            <Power size={14} /> Exit Delivery Hub
          </button>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================= */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto max-h-screen">
        {/* Top Sticky Header */}
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black font-sora tracking-tight text-slate-900 dark:text-white capitalize">
                {activeTab === "overview" ? "Fleet Logistics Hub" : `${activeTab} Management`}
              </h1>
              <Badge variant="outline" className="text-[10px] font-bold text-teal-600 border-teal-200">
                FLEET ACTIVE
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pick up packages from verified store vendors and fulfill door-to-door customer dropoffs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab !== "overview" && (
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 font-medium transition"
                />
              </div>
            )}

            <button
              onClick={loadAllData}
              disabled={refreshing}
              className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition border border-slate-200/80 dark:border-slate-700 flex items-center justify-center"
              title="Refresh Fleet Data"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin text-teal-600" : ""} />
            </button>
          </div>
        </header>

        {/* Tab Content */}
        <div className="p-8 space-y-8 flex-1">
          {/* ========================================================= */}
          {/* 1. OVERVIEW TAB */}
          {/* ========================================================= */}
          {activeTab === "overview" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              {/* Top Hero KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-teal-500 via-emerald-600 to-teal-700 text-white shadow-xl shadow-teal-500/10">
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-teal-100">
                        Available Pickups
                      </span>
                      <div className="p-2 bg-white/15 backdrop-blur-md rounded-xl">
                        <PackageOpen size={18} />
                      </div>
                    </div>
                    <p className="text-3xl font-black font-sora tracking-tight">
                      {availableOrders.length}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-teal-100 font-medium">
                      <Store size={14} className="text-emerald-300" />
                      <span>Ready for pickup at partner shops</span>
                    </div>
                  </div>
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Active In-Transit
                    </span>
                    <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl">
                      <Truck size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {activeShipments.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Packages out for delivery</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Reverse Pickups
                    </span>
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-xl">
                      <RotateCcw size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-amber-600 dark:text-amber-400">
                    {returnPickups.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Customer return assignments</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Estimated Earnings
                    </span>
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-xl">
                      <IndianRupee size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-emerald-600 dark:text-emerald-400">
                    ₹{totalEarnings}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">{completedShipments.length} completed dropoffs</p>
                </div>
              </div>

              {/* Quick Actions Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Available Jobs ({availableOrders.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Inspect orders that store vendors have marked ready to pick up.
                  </p>
                  <button
                    onClick={() => setActiveTab("available")}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    View Available Pickups
                  </button>
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    In-Transit ({activeShipments.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Update delivery status to customer destination addresses.
                  </p>
                  <button
                    onClick={() => setActiveTab("active")}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    View Active Shipments
                  </button>
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Reverse Pickups ({returnPickups.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pick up returned items from customer homes and return to vendor store.
                  </p>
                  <button
                    onClick={() => setActiveTab("returns")}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    Inspect Return Pickups
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 2. AVAILABLE JOBS TAB */}
          {/* ========================================================= */}
          {activeTab === "available" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {filterList(availableOrders, ["_id", "vendorId.shopName", "customer.name", "customer.address"]).map((order) => (
                <div
                  key={order._id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow"
                >
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-teal-600 dark:text-teal-400 font-mono">
                        #{order._id.slice(-6).toUpperCase()}
                      </span>
                      <Badge className="px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase bg-teal-50 text-teal-700 dark:bg-teal-950/40 border-teal-200">
                        Ready to Pick
                      </Badge>
                    </div>

                    {/* Route Visualizer */}
                    <div className="space-y-3 pt-2">
                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Pickup Store</span>
                        <p className="font-bold text-slate-900 dark:text-white text-xs mt-0.5">
                          {order.vendorId?.shopName || "Store Vendor"}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone size={11} /> {order.vendorId?.mobile || "—"}
                        </p>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Dropoff Destination</span>
                        <p className="font-bold text-slate-900 dark:text-white text-xs mt-0.5">
                          {order.customer?.name}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-start gap-1 mt-0.5">
                          <MapPin size={11} className="shrink-0 mt-0.5" />
                          <span>{order.customer?.address}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span>Order Value: ₹{order.totalAmount}</span>
                      <span className="text-teal-600 dark:text-teal-400 font-bold">+₹40 Fee</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleAcceptDelivery(order._id)}
                    className="w-full mt-5 py-3 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-teal-500/20 transition"
                  >
                    Accept Delivery Job
                  </button>
                </div>
              ))}

              {availableOrders.length === 0 && (
                <div className="col-span-full py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                  No packages waiting for pickup right now.
                </div>
              )}
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 3. ACTIVE SHIPMENTS TAB */}
          {/* ========================================================= */}
          {activeTab === "active" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {filterList(
                myShipments.filter((o) => o.status !== "delivered" && o.status !== "cancelled"),
                ["_id", "vendorId.shopName", "customer.name", "customer.address"]
              ).map((order) => (
                <div
                  key={order._id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
                >
                  <div className="md:col-span-3 space-y-1">
                    <span className="font-bold text-xs text-blue-600 dark:text-blue-400 font-mono">
                      #{order._id.slice(-6).toUpperCase()}
                    </span>
                    <Badge className="px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase bg-blue-50 text-blue-700 dark:bg-blue-950/40 block w-fit">
                      {order.status === "confirmed" ? "Accepted Pickup" : order.status}
                    </Badge>
                  </div>

                  <div className="md:col-span-3 text-xs space-y-0.5 border-l-2 border-teal-500 pl-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Pickup Point</span>
                    <p className="font-bold text-slate-900 dark:text-white">{order.vendorId?.shopName}</p>
                    <p className="text-slate-500">{order.vendorId?.mobile}</p>
                  </div>

                  <div className="md:col-span-3 text-xs space-y-0.5 border-l-2 border-emerald-500 pl-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Destination Drop</span>
                    <p className="font-bold text-slate-900 dark:text-white">{order.customer?.name}</p>
                    <p className="text-slate-500 truncate">{order.customer?.address}</p>
                  </div>

                  <div className="md:col-span-3 flex justify-end gap-2">
                    {order.status === "confirmed" && (
                      <button
                        onClick={() => handleUpdateStatus(order._id, "shipped")}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                      >
                        Start Dispatch
                      </button>
                    )}
                    {order.status === "shipped" && (
                      <button
                        onClick={() => handleUpdateStatus(order._id, "delivered")}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                      >
                        Confirm Delivered
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {activeShipments.length === 0 && (
                <div className="py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                  No active packages in transit. Check **Available Jobs** to accept pick-ups.
                </div>
              )}
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 4. RETURN PICKUPS TAB */}
          {/* ========================================================= */}
          {activeTab === "returns" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {filterList(returnPickups, ["_id", "orderNumber", "customer.name", "customer.address"]).map((ret) => (
                <div
                  key={ret._id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-amber-200/70 dark:border-amber-900/40 shadow-sm p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-xs text-amber-600 font-mono">
                        Return #{ret._id.slice(-6).toUpperCase()}
                      </span>
                      <Badge className="px-2.5 py-0.5 text-[9px] font-bold rounded-full uppercase bg-amber-50 text-amber-700 border-amber-200">
                        {ret.status.replace(/_/g, " ")}
                      </Badge>
                    </div>

                    <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-400">Customer Pickup Address</span>
                      <p className="font-bold text-slate-900 dark:text-white">{ret.customer?.name}</p>
                      <p className="text-slate-500">{ret.customer?.phone}</p>
                      <p className="text-slate-500">{ret.customer?.address}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                    {ret.status === "PICKUP_ASSIGNED" && (
                      <button
                        onClick={() => handleMarkReturnPickedUp(ret._id)}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition"
                      >
                        Confirm Picked Up from Customer
                      </button>
                    )}
                    {ret.status === "PICKED_UP" && (
                      <button
                        onClick={() => handleMarkReturnReceived(ret._id)}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                      >
                        Confirm Handover to Store / Hub
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {returnPickups.length === 0 && (
                <div className="col-span-full py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                  No return pickups assigned to you currently.
                </div>
              )}
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 5. HISTORY TAB */}
          {/* ========================================================= */}
          {activeTab === "history" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="p-4 pl-6">Order Reference</th>
                      <th className="p-4">Store Vendor</th>
                      <th className="p-4">Customer Destination</th>
                      <th className="p-4">Dropoff Date</th>
                      <th className="p-4 pr-6 text-right">Rider Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(completedShipments, ["_id", "vendorId.shopName", "customer.name", "customer.address"]).map((o) => (
                      <tr
                        key={o._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <span className="font-bold text-slate-900 dark:text-white font-mono">
                            #{o._id.slice(-8).toUpperCase()}
                          </span>
                        </td>
                        <td className="p-4 text-slate-800 dark:text-slate-200">{o.vendorId?.shopName || "Partner Shop"}</td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900 dark:text-white">{o.customer?.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{o.customer?.address}</p>
                        </td>
                        <td className="p-4 text-slate-500">{o.updatedAt ? new Date(o.updatedAt).toLocaleDateString() : "—"}</td>
                        <td className="p-4 pr-6 text-right font-bold text-emerald-600 dark:text-emerald-400">
                          +₹40.00
                        </td>
                      </tr>
                    ))}

                    {completedShipments.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          No completed dropoffs recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
};

export default DeliveryDashboard;
