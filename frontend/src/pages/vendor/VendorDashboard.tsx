import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Store,
  Plus,
  Trash2,
  Edit2,
  ShoppingBag,
  TrendingUp,
  Package,
  Users,
  X,
  RefreshCw,
  CheckCircle,
  Truck,
  PackageCheck,
  RotateCcw,
  IndianRupee,
  Search,
  Power,
  ChevronRight,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  Eye,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { API_URL as API_BASE, formatImageUrl } from "@/lib/utils";

const VendorDashboard: React.FC = () => {
  const { toast } = useToast();
  const [vendor, setVendor] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "orders" | "returns" | "financials">("overview");

  // State lists
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [vendorReturns, setVendorReturns] = useState<any[]>([]);
  const [selectedReturnImage, setSelectedReturnImage] = useState<string | null>(null);
  const [tableSearch, setTableSearch] = useState<string>("");

  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalRevenue: 0,
  });

  const [ledgerSummary, setLedgerSummary] = useState({
    availableBalance: 0,
    pendingHold: 0,
    totalSettled: 0,
    totalEarned: 0,
  });
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);

  // Modal controls
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editProduct, setEditProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Form Fields
  const [productForm, setProductForm] = useState({ name: "", price: "", stock: "", category: "Food", description: "" });
  const [productImages, setProductImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<{ url: string; public_id: string }[]>([]);
  const [deletedImageIds, setDeletedImageIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("vendor");
      if (stored) {
        setVendor(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadVendorData = async () => {
    if (!vendor?._id) return;
    try {
      setRefreshing(true);
      const [statsRes, productsRes, ordersRes] = await Promise.all([
        axios.get(`/vendor-dashboard/${vendor._id}`).catch(() => ({ data: {} })),
        axios.get(`/products/vendor/${vendor._id}`).catch(() => ({ data: [] })),
        axios.get(`/orders/vendor/${vendor._id}`).catch(() => ({ data: [] })),
      ]);

      if (statsRes.data) setStats(statsRes.data);
      if (Array.isArray(productsRes.data)) setProducts(productsRes.data);
      if (Array.isArray(ordersRes.data)) setOrders(ordersRes.data);

      // Load returns for this vendor
      const returnsRes = await axios.get(`/returns/vendor/${vendor._id}`).catch(() => ({ data: { returns: [] } }));
      if (returnsRes.data?.returns) {
        setVendorReturns(returnsRes.data.returns);
      }

      // Load Financial Ledger & Balance
      const balanceRes = await axios.get(`/payments/balance/vendor/${vendor._id}`).catch(() => ({ data: { balance: {} } }));
      if (balanceRes.data?.balance) {
        setLedgerSummary(balanceRes.data.balance);
      }

      const ledgerRes = await axios.get(`/payments/ledger/vendor/${vendor._id}`).catch(() => ({ data: { entries: [] } }));
      if (ledgerRes.data?.entries) {
        setLedgerEntries(ledgerRes.data.entries);
      }
    } catch (err) {
      console.error("Failed to load vendor dashboard details", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (vendor) {
      loadVendorData();
    }
  }, [vendor]);

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("vendorId", vendor._id);
    data.append("name", productForm.name);
    data.append("price", productForm.price);
    data.append("stock", productForm.stock);
    data.append("category", productForm.category);
    data.append("description", productForm.description);

    productImages.forEach((file) => {
      data.append("images", file);
    });

    try {
      await axios.post("/products", data);
      toast({ title: "Product added successfully!" });
      setShowAddProduct(false);
      setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
      setProductImages([]);
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to add product", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    setLoading(true);
    const data = new FormData();
    data.append("name", productForm.name);
    data.append("price", productForm.price);
    data.append("stock", productForm.stock);
    data.append("category", productForm.category);
    data.append("description", productForm.description);
    data.append("deletedImageIds", JSON.stringify(deletedImageIds));

    productImages.forEach((file) => {
      data.append("images", file);
    });

    try {
      await axios.put(`/products/${editProduct._id}`, data);
      toast({ title: "Product updated successfully!" });
      setEditProduct(null);
      setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
      setProductImages([]);
      setDeletedImageIds([]);
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to update product", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await axios.delete(`/products/${id}`);
      toast({ title: "Product removed from store!" });
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to delete product", variant: "destructive" });
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      await axios.patch(`/orders/${orderId}/status`, { status });
      toast({ title: `Order marked as ${status.replace(/_/g, " ")}!` });
      loadVendorData();
    } catch (err) {
      toast({ title: "Failed to update order status", variant: "destructive" });
    }
  };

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

  const pendingOrdersCount = orders.filter((o) => ["pending", "confirmed", "processing"].includes(o.status)).length;
  const activeReturnsCount = vendorReturns.filter((r) => r.status !== "REFUNDED" && r.status !== "RETURN_REJECTED").length;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-500/20">
      <Helmet>
        <title>Merchant Portal | ILovePets Vendor</title>
      </Helmet>

      <aside className="w-72 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0 sticky top-0 h-screen z-30 transition-all">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 p-0.5 shadow-lg shadow-amber-500/20 flex items-center justify-center">
                <Store size={22} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight font-sora text-slate-900 dark:text-white">
                    {vendor?.shopName || "ILovePets"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60">
                    Vendor Partner
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Storefront Active
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Node :3001</span>
          </div>

          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Store Management
            </p>

            <button
              onClick={() => {
                setActiveTab("overview");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Store size={18} />
                <span>Overview</span>
              </div>
              {activeTab === "overview" && <ChevronRight size={14} className="opacity-80" />}
            </button>

            <button
              onClick={() => {
                setActiveTab("products");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "products"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Package size={18} />
                <span>My Products</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{products.length}</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("orders");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "orders"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={18} />
                <span>Incoming Orders</span>
              </div>
              {pendingOrdersCount > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "orders"
                      ? "bg-white text-orange-700"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {pendingOrdersCount}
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
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <RotateCcw size={18} />
                <span>Return Requests</span>
              </div>
              {activeReturnsCount > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "returns"
                      ? "bg-white text-orange-700"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  {activeReturnsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("financials");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "financials"
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <IndianRupee size={18} />
                <span>Earnings & Ledger</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-600 to-orange-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              {vendor?.name ? vendor.name.slice(0, 2).toUpperCase() : "VN"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">
                {vendor?.name || "Merchant Owner"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{vendor?.email}</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("vendor");
              window.location.href = "/login";
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl transition text-xs font-bold border border-rose-200/60 dark:border-rose-900/30"
          >
            <Power size={14} /> Exit Store Panel
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto max-h-screen">
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black font-sora tracking-tight text-slate-900 dark:text-white capitalize">
                {activeTab === "overview" ? "Merchant Command Center" : `${activeTab} Management`}
              </h1>
              <Badge variant="outline" className="text-[10px] font-bold text-amber-600 border-amber-200">
                LIVE STORE
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage inventory catalogs, dispatch incoming customer orders, and track payout ledgers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab !== "overview" && activeTab !== "financials" && (
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 font-medium transition"
                />
              </div>
            )}

            <button
              onClick={loadVendorData}
              disabled={refreshing}
              className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition border border-slate-200/80 dark:border-slate-700 flex items-center justify-center"
              title="Refresh Store Data"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin text-amber-600" : ""} />
            </button>

            <button
              onClick={() => {
                setProductForm({ name: "", price: "", stock: "", category: "Food", description: "" });
                setProductImages([]);
                setShowAddProduct(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl font-bold text-xs shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02]"
            >
              <Plus size={16} /> Add Product
            </button>
          </div>
        </header>

        <div className="p-8 space-y-8 flex-1">
          {activeTab === "overview" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white shadow-xl shadow-amber-500/10">
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-100">
                        Total Store Revenue
                      </span>
                      <div className="p-2 bg-white/15 backdrop-blur-md rounded-xl">
                        <IndianRupee size={18} />
                      </div>
                    </div>
                    <p className="text-3xl font-black font-sora tracking-tight">
                      ₹{stats.totalRevenue.toLocaleString()}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-100 font-medium">
                      <TrendingUp size={14} className="text-emerald-300" />
                      <span>{stats.totalOrders} total completed checkouts</span>
                    </div>
                  </div>
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Catalog Products
                    </span>
                    <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl">
                      <Package size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats.totalProducts}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Active items in marketplace</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Incoming Orders
                    </span>
                    <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 rounded-xl">
                      <ShoppingBag size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats.totalOrders}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">{pendingOrdersCount} awaiting fulfillment</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Available Balance
                    </span>
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 rounded-xl">
                      <IndianRupee size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-emerald-600 dark:text-emerald-400">
                    ₹{(ledgerSummary.availableBalance || 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Ready for settlement payout</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-base font-sora text-slate-900 dark:text-white">
                    Fulfillment Pipeline Overview
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Pending Orders</span>
                      <span className="text-2xl font-black font-sora text-amber-600 mt-1 block">
                        {pendingOrdersCount}
                      </span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Return Requests</span>
                      <span className="text-2xl font-black font-sora text-rose-600 mt-1 block">
                        {vendorReturns.length}
                      </span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">In Hold Queue</span>
                      <span className="text-2xl font-black font-sora text-blue-600 mt-1 block">
                        ₹{(ledgerSummary.pendingHold || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
                  <h3 className="font-extrabold text-base font-sora text-slate-900 dark:text-white">
                    Quick Actions
                  </h3>
                  <button
                    onClick={() => setActiveTab("orders")}
                    className="w-full p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 transition"
                  >
                    <span>Process Pending Orders</span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>
                  <button
                    onClick={() => setActiveTab("products")}
                    className="w-full p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 transition"
                  >
                    <span>Update Product Stocks</span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>
                  <button
                    onClick={() => setActiveTab("returns")}
                    className="w-full p-3 rounded-2xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200 transition"
                  >
                    <span>Inspect Return Requests</span>
                    <ChevronRight size={14} className="text-slate-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "products" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filterList(products, ["name", "category", "description"]).map((p) => (
                  <div
                    key={p._id}
                    className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow group"
                  >
                    <div>
                      <div className="relative w-full h-44 overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <img
                          src={p.imageUrl ? formatImageUrl(p.imageUrl, API_BASE) : "https://via.placeholder.com/300x180?text=Product+Image"}
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-lg text-slate-800 dark:text-slate-200">
                          {p.category}
                        </span>
                      </div>
                      <div className="p-5 space-y-2">
                        <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1">{p.name}</h3>
                        <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2">
                          {p.description || "No description provided."}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 mt-auto">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase block">Stock: {p.stock}</span>
                        <span className="font-black font-sora text-base text-slate-900 dark:text-white">
                          ₹{p.price}
                        </span>
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          onClick={() => {
                            setEditProduct(p);
                            setProductForm({
                              name: p.name,
                              price: p.price.toString(),
                              stock: p.stock.toString(),
                              category: p.category,
                              description: p.description || "",
                            });
                            setExistingImages(p.images || []);
                            setProductImages([]);
                            setDeletedImageIds([]);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition"
                          title="Edit Product"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p._id)}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                          title="Delete Product"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {products.length === 0 && (
                  <div className="col-span-full py-16 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
                    No products found in your inventory catalog.
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "orders" && (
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
                      <th className="p-4 pl-6">Order ID & Date</th>
                      <th className="p-4">Customer Details</th>
                      <th className="p-4">Items Ordered</th>
                      <th className="p-4">Total Amount</th>
                      <th className="p-4">Delivery Rider</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(orders, ["_id", "customer.name", "customer.phone", "status"]).map((o) => (
                      <tr
                        key={o._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <span className="font-bold text-slate-900 dark:text-white font-mono text-xs block">
                            #{o._id.slice(-8).toUpperCase()}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900 dark:text-white">{o.customer?.name}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{o.customer?.phone}</p>
                        </td>
                        <td className="p-4 space-y-1">
                          {o.items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="text-slate-800 dark:text-slate-200">{item.name}</span>
                              <span className="text-slate-400 font-mono text-[10px]">x{item.qty || item.quantity || 1}</span>
                            </div>
                          ))}
                        </td>
                        <td className="p-4 font-black font-sora text-sm text-slate-900 dark:text-white">
                          ₹{o.totalAmount.toLocaleString()}
                        </td>
                        <td className="p-4">
                          {o.agentId ? (
                            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-bold">
                              <Truck size={13} /> {o.agentId.name}
                            </div>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                              Awaiting Rider...
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                              o.status === "completed" || o.status === "delivered"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                                : o.status === "shipped"
                                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40"
                                : o.status === "ready_to_pick"
                                ? "bg-teal-50 text-teal-700 dark:bg-teal-950/40"
                                : o.status === "cancelled"
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40"
                            }`}
                          >
                            {o.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {(o.status === "pending" || o.status === "confirmed" || o.status === "processing") && (
                              <button
                                onClick={() => handleUpdateOrderStatus(o._id, "ready_to_pick")}
                                className="p-2 bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950/40 rounded-xl transition"
                                title="Mark Ready to Pick"
                              >
                                <PackageCheck size={15} />
                              </button>
                            )}
                            <button
                              onClick={() => handleUpdateOrderStatus(o._id, "shipped")}
                              className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 rounded-xl transition"
                              title="Mark as Shipped"
                            >
                              <Truck size={15} />
                            </button>
                            <button
                              onClick={() => handleUpdateOrderStatus(o._id, "delivered")}
                              className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 rounded-xl transition"
                              title="Mark as Delivered"
                            >
                              <CheckCircle size={15} />
                            </button>
                            <button
                              onClick={() => handleUpdateOrderStatus(o._id, "cancelled")}
                              className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 rounded-xl transition"
                              title="Cancel Order"
                            >
                              <X size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-400">
                          No incoming orders registered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeTab === "returns" && (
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
                      <th className="p-4 pl-6">Return Reference</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">Returned Product(s)</th>
                      <th className="p-4">Reason / Note</th>
                      <th className="p-4">Photo Evidence</th>
                      <th className="p-4">Refund Amount</th>
                      <th className="p-4 pr-6 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(vendorReturns, ["_id", "customer.name", "orderNumber"]).map((ret: any) => (
                      <tr
                        key={ret._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <span className="font-mono font-bold text-slate-900 dark:text-white block text-xs">
                            #{ret._id.slice(-8).toUpperCase()}
                          </span>
                          <span className="text-[10px] text-slate-400">Order #{ret.orderNumber || "—"}</span>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900 dark:text-white">{ret.customer?.name || "Customer"}</p>
                          <p className="text-slate-400 text-[11px] font-mono">{ret.customer?.phone || "—"}</p>
                        </td>
                        <td className="p-4 space-y-1">
                          {ret.items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="text-slate-800 dark:text-slate-200">{item.name}</span>
                              <span className="text-slate-400 font-mono text-[10px]">x{item.quantity}</span>
                            </div>
                          ))}
                        </td>
                        <td className="p-4">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                            {(ret.items?.[0]?.reason || "OTHER").replace(/_/g, " ")}
                          </span>
                          {ret.items?.[0]?.description && (
                            <p className="text-slate-500 text-[11px] mt-1 line-clamp-2 italic">
                              "{ret.items[0].description}"
                            </p>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {ret.items?.flatMap((i: any) => i.images || []).map((imgUrl: string, imgIdx: number) => (
                              <img
                                key={imgIdx}
                                src={imgUrl}
                                alt="Evidence"
                                onClick={() => setSelectedReturnImage(imgUrl)}
                                className="w-9 h-9 object-cover rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer hover:opacity-80 transition"
                              />
                            ))}
                            {(!ret.items || !ret.items.some((i: any) => i.images && i.images.length > 0)) && (
                              <span className="text-slate-400 text-[11px] italic">No photos</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4 font-black font-sora text-sm text-blue-600 dark:text-blue-400">
                          ₹{ret.totalRefundAmount?.toLocaleString() || 0}
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-block border ${
                              ret.status === "REFUNDED"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : ret.status === "RETURN_REJECTED"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {ret.status.replace(/_/g, " ")}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {vendorReturns.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-12 text-center text-slate-400">
                          No return requests found for your store items.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeTab === "financials" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Available Balance</span>
                    <p className="text-2xl font-black font-sora text-emerald-600 dark:text-emerald-400 mt-1">
                      ₹{(ledgerSummary.availableBalance || 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Disbursable payout credit</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
                    <IndianRupee size={22} />
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Hold Queue</span>
                    <p className="text-2xl font-black font-sora text-amber-600 dark:text-amber-400 mt-1">
                      ₹{(ledgerSummary.pendingHold || 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Held during 7-day return window</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
                    <Clock size={22} />
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Settled</span>
                    <p className="text-2xl font-black font-sora text-blue-600 dark:text-blue-400 mt-1">
                      ₹{(ledgerSummary.totalSettled || 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Paid to vendor bank account</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600">
                    <ShieldCheck size={22} />
                  </div>
                </div>
              </div>

              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Immutable Transaction Ledger
                  </h3>
                  <p className="text-xs text-slate-500">Automated commission deductions and order credits</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="p-4 pl-6">Entry Type</th>
                        <th className="p-4">Gross Amount</th>
                        <th className="p-4">Platform Fee</th>
                        <th className="p-4">Net Credit</th>
                        <th className="p-4">Balance After</th>
                        <th className="p-4">Date</th>
                        <th className="p-4 pr-6 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                      {ledgerEntries.map((entry: any) => (
                        <tr
                          key={entry._id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-4 pl-6">
                            <p className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">
                              {entry.type}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">{entry.referenceId || "Store Sale"}</p>
                          </td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">
                            ₹{entry.grossAmount?.toLocaleString() || 0}
                          </td>
                          <td className="p-4 text-rose-500 font-semibold">
                            -₹{entry.platformFee?.toLocaleString() || 0}
                          </td>
                          <td className="p-4 font-black font-sora text-sm text-emerald-600 dark:text-emerald-400">
                            ₹{entry.netAmount?.toLocaleString()}
                          </td>
                          <td className="p-4 font-mono text-slate-600 dark:text-slate-300">
                            ₹{entry.balanceAfter?.toLocaleString()}
                          </td>
                          <td className="p-4 text-slate-500 text-[11px]">
                            {new Date(entry.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                entry.status === "CONFIRMED"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                                  : "bg-amber-50 text-amber-700 dark:bg-amber-950/40"
                              }`}
                            >
                              {entry.status}
                            </span>
                          </td>
                        </tr>
                      ))}

                      {ledgerEntries.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-12 text-center text-slate-400">
                            No ledger transactions recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {(showAddProduct || editProduct) && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                  {editProduct ? "Edit Product Details" : "Add Store Product"}
                </h3>
                <button
                  onClick={() => {
                    setShowAddProduct(false);
                    setEditProduct(null);
                  }}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={editProduct ? handleEditProduct : handleAddProduct} className="p-6 space-y-4">
                <input
                  placeholder="Product Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 outline-none"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />

                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    placeholder="Price (₹)"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  />
                  <input
                    type="number"
                    placeholder="Stock count"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 outline-none"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  />
                </div>

                <select
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 outline-none text-slate-800 dark:text-slate-200"
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                >
                  <option value="Food">Food</option>
                  <option value="Toys">Toys</option>
                  <option value="Accessories">Accessories</option>
                  <option value="Clothing">Clothing</option>
                  <option value="Grooming">Grooming</option>
                </select>

                <textarea
                  placeholder="Product Description"
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-amber-500/20 outline-none resize-none"
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                />

                {editProduct && existingImages.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-2">Current Images</label>
                    <div className="flex flex-wrap gap-2">
                      {existingImages.map((img) => (
                        <div key={img.public_id} className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group">
                          <img src={formatImageUrl(img.url, API_BASE)} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              setDeletedImageIds((prev) => [...prev, img.public_id]);
                              setExistingImages((prev) => prev.filter((item) => item.public_id !== img.public_id));
                            }}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Upload Images (Max 5)</label>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-50 file:text-amber-700"
                    onChange={(e) => {
                      if (e.target.files) {
                        const filesArray = Array.from(e.target.files);
                        setProductImages((prev) => [...prev, ...filesArray].slice(0, 5));
                      }
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl font-bold text-xs transition shadow-md shadow-amber-500/20"
                >
                  {loading ? "Saving..." : editProduct ? "Update Product" : "Add Store Product"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedReturnImage && (
          <div
            onClick={() => setSelectedReturnImage(null)}
            className="fixed inset-0 bg-slate-900/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative max-w-xl max-h-[85vh] bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl p-3 border border-slate-200 dark:border-slate-800"
            >
              <img
                src={selectedReturnImage}
                alt="Evidence Preview"
                className="max-h-[75vh] w-auto mx-auto object-contain rounded-2xl"
              />
              <button
                onClick={() => setSelectedReturnImage(null)}
                className="absolute top-5 right-5 bg-slate-900/80 text-white rounded-full p-2 hover:bg-slate-900 transition"
              >
                <X size={16} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VendorDashboard;
