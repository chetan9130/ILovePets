import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import {
  Users,
  Store,
  Stethoscope,
  LayoutDashboard,
  Plus,
  Trash2,
  FileText,
  DollarSign,
  TrendingUp,
  Power,
  Eye,
  Check,
  X,
  Menu,
  FileCode,
  UserCheck,
  Truck,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Package,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  ChevronRight,
  Phone,
  Mail,
  MapPin,
  Clock,
  ArrowUpRight,
  ExternalLink,
  Ban,
  Download,
  Trophy,
  Heart,
  BookOpen,
  Image as ImageIcon,
  PawPrint,
  ShoppingBag,
  Pencil,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { clearRoleSession, extendRoleSession, getRemainingSessionMs } from "@/lib/session";
import AdminExecutiveTabs from "@/components/admin/AdminExecutiveTabs";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Stats {
  vetsCount: number;
  agentsCount: number;
  vendorsCount: number;
  petsCount: number;
  ordersCount: number;
  totalRevenue: number;
}

const AdminDashboard: React.FC = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<
    "overview" | "vets" | "agents" | "vendors" | "delivery" | "financials" | "returns" | "contest" | "products" | "blogs" | "media" | "customers" | "pets" | "orders"
  >("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const selectTab = (
    tab: "overview" | "vets" | "agents" | "vendors" | "delivery" | "financials" | "returns" | "contest" | "products" | "blogs" | "media" | "customers" | "pets" | "orders"
  ) => {
    setActiveTab(tab);
    setTableSearch("");
    setSidebarOpen(false);
  };

  // State Lists
  const [vets, setVets] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [adminReturns, setAdminReturns] = useState<any[]>([]);
  const [contestEntries, setContestEntries] = useState<any[]>([]);
  const [selectedContestEntry, setSelectedContestEntry] = useState<any | null>(null);
  const [showContestEditModal, setShowContestEditModal] = useState<boolean>(false);
  const [editingContestId, setEditingContestId] = useState<string | null>(null);
  const [contestForm, setContestForm] = useState({
    petName: "",
    ownerName: "",
    email: "",
    cityState: "",
    story: "",
    photoUrl: "",
    votes: "0",
    status: "approved",
  });
  const [adminProducts, setAdminProducts] = useState<any[]>([]);
  const [adminArticles, setAdminArticles] = useState<any[]>([]);
  const [adminMedia, setAdminMedia] = useState<any[]>([]);
  const [adminMediaTotal, setAdminMediaTotal] = useState<number>(0);
  const [adminCustomers, setAdminCustomers] = useState<any[]>([]);
  const [adminPets, setAdminPets] = useState<any[]>([]);
  const [sessionRemainingMs, setSessionRemainingMs] = useState<number>(() => getRemainingSessionMs("admin"));
  const [returnStatusFilter, setReturnStatusFilter] = useState<string>("ALL");
  const [returnSearch, setReturnSearch] = useState<string>("");
  const [tableSearch, setTableSearch] = useState<string>("");
  const [selectedReturnDetail, setSelectedReturnDetail] = useState<any | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>("");
  const [selectedDeliveryPartnerForPickup, setSelectedDeliveryPartnerForPickup] = useState<string>("");
  const [processingReturnAction, setProcessingReturnAction] = useState<boolean>(false);

  const [stats, setStats] = useState<Stats>({
    vetsCount: 0,
    agentsCount: 0,
    vendorsCount: 0,
    petsCount: 0,
    ordersCount: 0,
    totalRevenue: 0,
  });

  // Financials & Settlements State
  const [financialOverview, setFinancialOverview] = useState({
    totalGrossRevenue: 0,
    totalPlatformCommission: 0,
    totalProviderEarnings: 0,
    totalProviderPayable: 0,
    totalSettledAmount: 0,
    pendingSettlementAmount: 0,
    eligibleSettlementAmount: 0,
    totalRefundAmount: 0,
    totalRefunded: 0,
    paidTransactionsCount: 0,
    recentPayments: [] as any[],
  });
  const [financialSubTab, setFinancialSubTab] = useState<"transactions" | "settlements" | "ledgers" | "commissions">("transactions");
  const [payments, setPayments] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [commissionConfigs, setCommissionConfigs] = useState<any[]>([]);
  const [editingCommission, setEditingCommission] = useState<any | null>(null);
  const [selectedTransactionDetail, setSelectedTransactionDetail] = useState<any | null>(null);
  const [transactionModuleFilter, setTransactionModuleFilter] = useState<string>("ALL");
  const [transactionStatusFilter, setTransactionStatusFilter] = useState<string>("ALL");
  const [transactionSearch, setTransactionSearch] = useState<string>("");

  // Modal / Add Form States
  const [showAddVet, setShowAddVet] = useState(false);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddDelivery, setShowAddDelivery] = useState(false);
  const [showDocModal, setShowDocModal] = useState<any | null>(null);

  // Form Field States
  const [vetForm, setVetForm] = useState({ name: "", email: "", mobile: "", experience: "" });
  const [vetPhotos, setVetPhotos] = useState<{ idProof?: File; license?: File; photo?: File }>({});

  const [agentForm, setAgentForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [agentPhotos, setAgentPhotos] = useState<{ idProof?: File }>({});

  const [vendorForm, setVendorForm] = useState({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
  const [vendorPhotos, setVendorPhotos] = useState<{ idProof?: File; license?: File; photo?: File; shopDocs?: File }>({});

  const [deliveryForm, setDeliveryForm] = useState({ name: "", email: "", phone: "", password: "" });

  // Loading States
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Universal CSV Exporter Helper
  const downloadCSV = (
    data: any[],
    filename: string,
    columns: { header: string; key: string | ((item: any) => any) }[]
  ) => {
    if (!data || data.length === 0) {
      toast({ title: `No ${filename.replace(/_/g, " ")} data available to download`, variant: "destructive" });
      return;
    }

    try {
      const headers = columns.map((c) => `"${c.header}"`).join(",");
      const rows = data.map((item) =>
        columns
          .map((col) => {
            let val = typeof col.key === "function" ? col.key(item) : item[col.key];
            if (val === undefined || val === null) val = "";
            const strVal = String(val).replace(/"/g, '""');
            return `"${strVal}"`;
          })
          .join(",")
      );

      const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${filename}_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({ title: `📥 ${filename}.csv downloaded successfully!` });
    } catch (err) {
      console.error("Export error:", err);
      toast({ title: "Failed to export data", variant: "destructive" });
    }
  };

  // Specific Module Exporters
  const exportTransactionsCSV = () => {
    downloadCSV(filteredPayments, "transactions_report", [
      { header: "Transaction ID", key: "_id" },
      { header: "Razorpay Order ID", key: (p) => p.razorpayOrderId || "—" },
      { header: "Module", key: (p) => p.module || "Order" },
      { header: "Customer Name", key: (p) => (p.userId?.firstName ? `${p.userId.firstName} ${p.userId.lastName || ""}` : p.customer?.name || "Customer") },
      { header: "Customer Email", key: (p) => p.userId?.email || p.customer?.email || "—" },
      { header: "Customer Phone", key: (p) => p.userId?.phone || p.customer?.phone || "—" },
      { header: "Gross Amount (USD)", key: (p) => p.grossAmount || p.amount || 0 },
      { header: "Platform Fee (USD)", key: (p) => p.platformCommission || 0 },
      { header: "Provider Share (USD)", key: (p) => p.providerAmount || 0 },
      { header: "Payment Method", key: (p) => p.paymentMethod || "Online / UPI" },
      { header: "Status", key: (p) => p.status || "PAID" },
      { header: "Created At", key: (p) => (p.createdAt ? new Date(p.createdAt).toLocaleString() : "—") },
    ]);
  };

  const exportOrdersCSV = () => {
    downloadCSV(orders, "orders_report", [
      { header: "Order ID", key: "_id" },
      { header: "Customer Name", key: (o) => o.customer?.name || o.shippingAddress?.fullName || "Customer" },
      { header: "Customer Phone", key: (o) => o.customer?.phone || o.shippingAddress?.phone || "—" },
      { header: "Customer Email", key: (o) => o.customer?.email || "—" },
      { header: "Items Count", key: (o) => o.items?.length || 0 },
      { header: "Total Amount (USD)", key: (o) => o.totalAmount || 0 },
      { header: "Payment Method", key: (o) => o.paymentMethod || "online" },
      { header: "Payment Status", key: (o) => o.paymentStatus || "paid" },
      { header: "Order Status", key: (o) => o.status || "pending" },
      { header: "Vendor Name", key: (o) => o.vendorId?.name || o.vendorId?.shopName || "Vendor" },
      { header: "Delivery Partner", key: (o) => o.deliveryPartnerId?.name || "Unassigned" },
      { header: "Order Date", key: (o) => (o.createdAt ? new Date(o.createdAt).toLocaleString() : "—") },
    ]);
  };

  const exportVetsCSV = () => {
    downloadCSV(vets, "veterinarians_list", [
      { header: "Vet ID", key: "_id" },
      { header: "Doctor Name", key: "name" },
      { header: "Email", key: "email" },
      { header: "Mobile", key: "mobile" },
      { header: "Experience (Years)", key: (v) => v.experience || 0 },
      { header: "Consultation Fee (USD)", key: (v) => v.fee || 500 },
      { header: "Verification Status", key: (v) => (v.isVerified ? "Verified" : "Pending") },
      { header: "Joined Date", key: (v) => (v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  const exportVendorsCSV = () => {
    downloadCSV(vendors, "vendors_list", [
      { header: "Vendor ID", key: "_id" },
      { header: "Owner Name", key: "name" },
      { header: "Shop Name", key: (v) => v.shopName || "—" },
      { header: "Email", key: "email" },
      { header: "Mobile", key: "mobile" },
      { header: "Shop Since", key: (v) => v.shopSince || "—" },
      { header: "Verification Status", key: (v) => (v.isVerified ? "Verified" : "Pending") },
      { header: "Joined Date", key: (v) => (v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  const exportAgentsCSV = () => {
    downloadCSV(agents, "adoption_agents_list", [
      { header: "Agent ID", key: "_id" },
      { header: "Agent Name", key: "name" },
      { header: "Email", key: "email" },
      { header: "Phone", key: (a) => a.phone || a.mobile || "—" },
      { header: "Verification Status", key: (a) => (a.isVerified ? "Verified" : "Pending") },
      { header: "Joined Date", key: (a) => (a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  const exportDeliveryCSV = () => {
    downloadCSV(deliveryPartners, "delivery_partners_list", [
      { header: "Partner ID", key: "_id" },
      { header: "Name", key: "name" },
      { header: "Email", key: "email" },
      { header: "Phone", key: (d) => d.phone || d.mobile || "—" },
      { header: "Vehicle Type", key: (d) => d.vehicleType || "Bike / 2-Wheeler" },
      { header: "Verification Status", key: (d) => (d.isVerified ? "Verified" : "Active") },
      { header: "Joined Date", key: (d) => (d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  const exportReturnsCSV = () => {
    downloadCSV(adminReturns, "returns_refunds_report", [
      { header: "Return ID", key: "_id" },
      { header: "Order ID", key: (r) => r.orderId?._id || r.orderId || "—" },
      { header: "Customer Name", key: (r) => r.userId?.name || r.userId?.email || "Customer" },
      { header: "Refund Amount (USD)", key: (r) => r.refundAmount || r.orderId?.totalAmount || 0 },
      { header: "Reason", key: "reason" },
      { header: "Status", key: "status" },
      { header: "Created At", key: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleString() : "—") },
    ]);
  };

  const exportSettlementsCSV = () => {
    downloadCSV(settlements, "provider_settlements_report", [
      { header: "Settlement ID", key: "_id" },
      { header: "Provider Name", key: (s) => s.providerId?.name || s.providerId?.shopName || "Provider" },
      { header: "Provider Type", key: "providerType" },
      { header: "Payable Amount (USD)", key: (s) => s.netPayableAmount ?? s.amount ?? 0 },
      { header: "Hold Release Date", key: (s) => (s.eligibleAt ? new Date(s.eligibleAt).toLocaleDateString() : "—") },
      { header: "Status", key: "status" },
      { header: "Date", key: (s) => (s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  const exportLedgersCSV = () => {
    downloadCSV(ledgerEntries, "provider_ledgers_report", [
      { header: "Ledger ID", key: "_id" },
      { header: "Provider ID", key: (l) => l.providerId || "—" },
      { header: "Entry Type", key: "type" },
      { header: "Gross Amount (USD)", key: (l) => l.grossAmount || 0 },
      { header: "Platform Fee (USD)", key: (l) => l.platformFee || 0 },
      { header: "Net Credit (USD)", key: (l) => l.netAmount || 0 },
      { header: "Balance After (USD)", key: (l) => l.balanceAfter || 0 },
      { header: "Status", key: "status" },
      { header: "Date", key: (l) => (l.createdAt ? new Date(l.createdAt).toLocaleDateString() : "—") },
    ]);
  };

  // Load Data
  const loadDashboardData = async () => {
    try {
      setRefreshing(true);
      const [statsRes, vetsRes, agentsRes, vendorsRes, dpRes, paymentsRes, ordersRes, ledgerRes] = await Promise.all([
        axios.get("/admin/stats").catch(() => ({ data: {} })),
        axios.get("/vets").catch(() => ({ data: [] })),
        axios.get("/agents").catch(() => ({ data: [] })),
        axios.get("/vendors").catch(() => ({ data: [] })),
        axios.get("/delivery-partners").catch(() => ({ data: [] })),
        axios.get("/admin/payments?limit=200").catch(() => ({ data: { payments: [] } })),
        axios.get("/orders?limit=200").catch(() => ({ data: [] })),
        axios.get("/admin/ledger?limit=200").catch(() => ({ data: { entries: [] } })),
      ]);

      if (statsRes?.data) setStats((prev) => ({ ...prev, ...statsRes.data }));
      if (Array.isArray(vetsRes?.data)) setVets(vetsRes.data);
      if (Array.isArray(agentsRes?.data)) setAgents(agentsRes.data);
      if (Array.isArray(vendorsRes?.data)) setVendors(vendorsRes.data);
      if (Array.isArray(dpRes?.data)) setDeliveryPartners(dpRes.data);
      if (Array.isArray(paymentsRes?.data?.payments)) setPayments(paymentsRes.data.payments);
      if (Array.isArray(ordersRes?.data)) setOrders(ordersRes.data);
      if (Array.isArray(ledgerRes?.data?.entries)) setLedgerEntries(ledgerRes.data.entries);

      // Load Returns
      const returnsRes = await axios.get("/admin/returns").catch(() => ({ data: { returns: [] } }));
      if (returnsRes.data?.returns) {
        setAdminReturns(returnsRes.data.returns);
      }

      // Load Financials
      const finRes = await axios.get("/admin/financial-overview").catch(() => ({ data: { data: {} } }));
      if (finRes.data?.data || finRes.data?.overview) {
        setFinancialOverview(finRes.data.data || finRes.data.overview);
      }

      const settleRes = await axios.get("/admin/settlements").catch(() => ({ data: { settlements: [] } }));
      if (settleRes.data?.settlements) {
        setSettlements(settleRes.data.settlements);
      }

      const commRes = await axios.get("/admin/commission-configs").catch(() => ({ data: { configs: [] } }));
      if (commRes.data?.configs) {
        setCommissionConfigs(commRes.data.configs);
      }

      const contestRes = await axios.get("/admin/pet-contest/entries").catch(() => ({ data: { entries: [] } }));
      if (Array.isArray(contestRes.data?.entries)) {
        setContestEntries(contestRes.data.entries);
      }

      const [prodRes, artRes, mediaRes, custRes, petsRes] = await Promise.all([
        axios.get("/admin/products").catch(() => ({ data: { products: [] } })),
        axios.get("/admin/articles").catch(() => ({ data: { articles: [] } })),
        axios.get("/admin/media?limit=60").catch(() => ({ data: { media: [], total: 0 } })),
        axios.get("/admin/customers").catch(() => ({ data: { customers: [] } })),
        axios.get("/admin/pets").catch(() => ({ data: { pets: [] } })),
      ]);
      if (Array.isArray(prodRes.data?.products)) setAdminProducts(prodRes.data.products);
      if (Array.isArray(artRes.data?.articles)) setAdminArticles(artRes.data.articles);
      if (Array.isArray(mediaRes.data?.media)) {
        setAdminMedia(mediaRes.data.media);
        setAdminMediaTotal(mediaRes.data.total || mediaRes.data.media.length);
      }
      if (Array.isArray(custRes.data?.customers)) setAdminCustomers(custRes.data.customers);
      if (Array.isArray(petsRes.data?.pets)) setAdminPets(petsRes.data.pets);
    } catch (err) {
      console.error("Failed to load admin dashboard data", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    const autoRefresh = window.setInterval(() => {
      loadDashboardData();
    }, 20000); // Live auto-refresh every 20s
    return () => window.clearInterval(autoRefresh);
  }, []);

  // Live 1-second session countdown timer
  useEffect(() => {
    const tick = window.setInterval(() => {
      setSessionRemainingMs(getRemainingSessionMs("admin"));
    }, 1000);
    return () => window.clearInterval(tick);
  }, []);

  const handleExtendSession = () => {
    extendRoleSession("admin");
    setSessionRemainingMs(getRemainingSessionMs("admin"));
    toast({ title: "Session Extended", description: "Admin session extended by 1 hour." });
  };

  const formatCountdown = (ms: number) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const openCreateContestEntry = () => {
    setEditingContestId(null);
    setContestForm({ petName: "", ownerName: "", email: "", cityState: "", story: "", photoUrl: "", votes: "0", status: "approved" });
    setShowContestEditModal(true);
  };

  const openEditContestEntry = (entry: any) => {
    setEditingContestId(entry._id);
    setContestForm({
      petName: entry.petName || "",
      ownerName: entry.ownerName || "",
      email: entry.email || "",
      cityState: entry.cityState || "",
      story: entry.story || "",
      photoUrl: entry.photoUrl || "",
      votes: String(entry.votes ?? 0),
      status: entry.status || "approved",
    });
    setShowContestEditModal(true);
  };

  const saveContestEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingContestId) {
        const res = await axios.patch(`/admin/pet-contest/entries/${editingContestId}`, contestForm);
        if (res.data?.entry) {
          setContestEntries((prev) => prev.map((item) => (item._id === editingContestId ? res.data.entry : item)));
          setSelectedContestEntry((prev: any) => (prev && prev._id === editingContestId ? res.data.entry : prev));
        }
        toast({ title: "Contest entry updated" });
      } else {
        const res = await axios.post("/admin/pet-contest/entries", contestForm);
        if (res.data?.entry) {
          setContestEntries((prev) => [res.data.entry, ...prev]);
        }
        toast({ title: "Contest entry created" });
      }
      setShowContestEditModal(false);
    } catch (err: any) {
      toast({ title: "Failed to save contest entry", description: err?.response?.data?.message, variant: "destructive" });
    }
  };

  const handleContestStatusChange = async (entryId: string, status: "approved" | "winner" | "hidden") => {
    try {
      const res = await axios.patch(`/admin/pet-contest/entries/${entryId}/status`, { status });
      if (res.data?.entry) {
        setContestEntries((prev) => prev.map((e) => (e._id === entryId ? res.data.entry : e)));
        setSelectedContestEntry((prev: any) => (prev && prev._id === entryId ? res.data.entry : prev));
      }
      toast({ title: `Contest entry marked as ${status}` });
    } catch {
      toast({ title: "Failed to update contest entry", variant: "destructive" });
    }
  };

  const handleDeleteContestEntry = async (entryId: string) => {
    if (!window.confirm("Delete this pet contest entry permanently?")) return;
    try {
      await axios.delete(`/admin/pet-contest/entries/${entryId}`);
      setContestEntries((prev) => prev.filter((e) => e._id !== entryId));
      setSelectedContestEntry((prev: any) => (prev && prev._id === entryId ? null : prev));
      toast({ title: "Contest entry deleted" });
    } catch {
      toast({ title: "Failed to delete contest entry", variant: "destructive" });
    }
  };

  const handleExportContestCSV = () => {
    downloadCSV(contestEntries, "pet_contest_entries", [
      { header: "Pet Name", key: (e) => e.petName || "" },
      { header: "Owner Name", key: (e) => e.ownerName || "" },
      { header: "Email", key: (e) => e.email || "" },
      { header: "City & State", key: (e) => e.cityState || "" },
      { header: "Votes", key: (e) => e.votes || 0 },
      { header: "Status", key: (e) => e.status || "approved" },
      { header: "Story", key: (e) => e.story || "" },
      { header: "Photo URL", key: (e) => e.photoUrl || "" },
      { header: "Submitted At", key: (e) => e.createdAt || "" },
    ]);
  };

  // Filtered Payments / Transactions
  const filteredPayments = payments
    .filter((p) => {
      if (transactionModuleFilter === "ALL") return true;
      return (p.module || "").toLowerCase() === transactionModuleFilter.toLowerCase();
    })
    .filter((p) => {
      if (transactionStatusFilter === "ALL") return true;
      return (p.status || "").toUpperCase() === transactionStatusFilter.toUpperCase();
    })
    .filter((p) => {
      if (!transactionSearch) return true;
      const q = transactionSearch.toLowerCase();
      const userName = `${p.userId?.firstName || ""} ${p.userId?.lastName || ""}`.toLowerCase();
      const customerName = (p.customer?.name || "").toLowerCase();
      const userEmail = (p.userId?.email || p.customer?.email || "").toLowerCase();
      const userPhone = (p.userId?.phone || p.customer?.phone || "").toLowerCase();
      const txnId = (p._id || "").toLowerCase();
      const razorpayId = (p.razorpayOrderId || p.razorpayPaymentId || "").toLowerCase();
      return (
        txnId.includes(q) ||
        razorpayId.includes(q) ||
        userName.includes(q) ||
        customerName.includes(q) ||
        userEmail.includes(q) ||
        userPhone.includes(q)
      );
    });

  const pendingReturnsCount = adminReturns.filter((r) => r.status === "RETURN_REQUESTED").length;
  const pendingSettlementsCount = settlements.filter((s) => s.status === "ELIGIBLE" || s.status === "PENDING").length;

  // Return Action Handlers
  const handleApproveReturn = async (returnId: string) => {
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/approve`);
      toast({ title: "✅ Return Request Approved!" });
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to approve return", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleRejectReturn = async (returnId: string) => {
    if (!rejectionReasonInput.trim()) {
      alert("Please provide a rejection reason.");
      return;
    }
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/reject`, {
        rejectionReason: rejectionReasonInput.trim(),
      });
      toast({ title: "Return Request Rejected" });
      setRejectionReasonInput("");
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to reject return", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleAssignPickup = async (returnId: string) => {
    if (!selectedDeliveryPartnerForPickup) {
      alert("Please select a delivery partner.");
      return;
    }
    try {
      setProcessingReturnAction(true);
      await axios.patch(`/admin/returns/${returnId}/assign-pickup`, {
        deliveryPartnerId: selectedDeliveryPartnerForPickup,
      });
      toast({ title: "🚚 Pickup Assigned to Delivery Partner!" });
      setSelectedDeliveryPartnerForPickup("");
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to assign pickup", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  const handleProcessReturnRefund = async (returnId: string) => {
    if (!confirm("Are you sure you want to process the Razorpay refund and adjust vendor ledger?")) return;
    try {
      setProcessingReturnAction(true);
      await axios.post(`/admin/returns/${returnId}/refund`);
      toast({ title: "💰 Refund Processed & Vendor Ledger Adjusted Successfully!" });
      loadDashboardData();
      if (selectedReturnDetail?._id === returnId) {
        const updated = await axios.get(`/returns/${returnId}`);
        setSelectedReturnDetail(updated.data.return);
      }
    } catch (err: any) {
      toast({ title: err.response?.data?.error || "Failed to process refund", variant: "destructive" });
    } finally {
      setProcessingReturnAction(false);
    }
  };

  // Handle Vet Actions
  const handleAddVet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vetForm.name);
    data.append("email", vetForm.email);
    data.append("mobile", vetForm.mobile);
    data.append("experience", vetForm.experience);
    if (vetPhotos.idProof) data.append("idProof", vetPhotos.idProof);
    if (vetPhotos.license) data.append("license", vetPhotos.license);
    if (vetPhotos.photo) data.append("photo", vetPhotos.photo);

    try {
      await axios.post("/vets", data);
      toast({ title: "Vet added successfully!" });
      setShowAddVet(false);
      setVetForm({ name: "", email: "", mobile: "", experience: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add vet", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteVet = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Vet?")) return;
    try {
      await axios.delete(`/vets/${id}`);
      toast({ title: "Vet deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete vet", variant: "destructive" });
    }
  };

  // Handle Agent Actions
  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", agentForm.name);
    data.append("email", agentForm.email);
    data.append("phone", agentForm.phone);
    data.append("password", agentForm.password);
    if (agentPhotos.idProof) data.append("idProof", agentPhotos.idProof);

    try {
      await axios.post("/agents", data);
      toast({ title: "Agent added successfully!" });
      setShowAddAgent(false);
      setAgentForm({ name: "", email: "", phone: "", password: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add agent", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAgent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Agent?")) return;
    try {
      await axios.delete(`/agents/${id}`);
      toast({ title: "Agent deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete agent", variant: "destructive" });
    }
  };

  // Handle Vendor Actions
  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vendorForm.name);
    data.append("shopName", vendorForm.shopName);
    data.append("email", vendorForm.email);
    data.append("mobile", vendorForm.mobile);
    data.append("shopSince", vendorForm.shopSince);
    data.append("submitBy", "admin");
    if (vendorPhotos.idProof) data.append("idProof", vendorPhotos.idProof);
    if (vendorPhotos.license) data.append("license", vendorPhotos.license);
    if (vendorPhotos.photo) data.append("photo", vendorPhotos.photo);
    if (vendorPhotos.shopDocs) data.append("shopDocs", vendorPhotos.shopDocs);

    try {
      await axios.post("/vendors", data);
      toast({ title: "Vendor added successfully!" });
      setShowAddVendor(false);
      setVendorForm({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add vendor", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVendorStatus = async (vendor: any) => {
    const newStatus = vendor.status === "active" ? "inactive" : "active";
    try {
      await axios.put(`/vendors/${vendor._id}`, { status: newStatus });
      toast({ title: `Vendor status set to ${newStatus}!` });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to update vendor status", variant: "destructive" });
    }
  };

  const handleDeleteVendor = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Vendor?")) return;
    try {
      await axios.delete(`/vendors/${id}`);
      toast({ title: "Vendor deleted successfully!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete vendor", variant: "destructive" });
    }
  };

  // Handle Delivery Partner Actions
  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("/delivery-partners", deliveryForm);
      toast({ title: "Delivery Partner added successfully!" });
      setShowAddDelivery(false);
      setDeliveryForm({ name: "", email: "", phone: "", password: "" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to add delivery partner", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDeliveryStatus = async (dp: any) => {
    const newStatus = dp.status === "active" ? "inactive" : "active";
    try {
      await axios.put(`/delivery-partners/${dp._id}`, { status: newStatus });
      toast({ title: `Delivery Partner status set to ${newStatus}!` });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Delivery Partner?")) return;
    try {
      await axios.delete(`/delivery-partners/${id}`);
      toast({ title: "Delivery Partner deleted!" });
      loadDashboardData();
    } catch (err) {
      toast({ title: "Failed to delete delivery partner", variant: "destructive" });
    }
  };

  const handleProcessSettlement = async (settlementId: string) => {
    try {
      setLoading(true);
      await axios.post(`/admin/settlements/${settlementId}/process`, {
        referenceNumber: "TXN_DISBURSE_" + Date.now(),
      });
      toast({ title: "✅ Settlement Disbursed & Ledger Debited!" });
      loadDashboardData();
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Failed to process settlement",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCommissionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommission) return;
    try {
      setLoading(true);
      await axios.put(`/admin/commission-configs/${editingCommission.module}`, {
        commissionPercentage: Number(editingCommission.commissionPercentage),
        fixedFee: Number(editingCommission.fixedFee || 0),
        isActive: Boolean(editingCommission.isActive),
      });
      toast({ title: "✅ Platform Commission Rule Updated!" });
      setEditingCommission(null);
      loadDashboardData();
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Failed to update commission config",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter helper for tables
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

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-500/20">
      <Helmet>
        <title>Admin Command Center | ILovePets Enterprise</title>
      </Helmet>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ========================================================= */}
      {/* SIDEBAR NAVIGATION */}
      {/* ========================================================= */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] h-[100dvh] bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col shrink-0 overflow-hidden transition-transform duration-200 ease-out lg:static lg:z-30 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Brand Header (pinned top) */}
        <div className="shrink-0 flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white border border-line shadow-sm flex items-center justify-center shrink-0">
              <img
                src="/favicon.svg"
                alt="ILovePets"
                className="h-7 w-7 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight font-sora text-slate-900 dark:text-white">
                  ILovePets
                </span>
                <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Command & Control
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Main Operations
          </p>

            <button
              onClick={() => selectTab("contest")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "contest"
                  ? "bg-gradient-to-r from-[#D91E2A] to-rose-600 text-white shadow-md shadow-rose-500/20"
                  : "bg-rose-50/70 text-[#D91E2A] hover:bg-rose-100/80 dark:bg-rose-950/30 dark:text-rose-300"
              }`}
            >
              <div className="flex items-center gap-3">
                <Trophy size={18} />
                <span>Pet Contest</span>
              </div>
              <span
                className={`px-2 py-0.5 text-[10px] font-black rounded-full font-mono ${
                  activeTab === "contest"
                    ? "bg-white text-[#D91E2A]"
                    : "bg-[#D91E2A] text-white"
                }`}
              >
                {contestEntries.length}
              </span>
            </button>

            <button
              onClick={() => selectTab("overview")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <LayoutDashboard size={18} />
                <span>Overview</span>
              </div>
              {activeTab === "overview" && <ChevronRight size={14} className="opacity-80" />}
            </button>

            <button
              onClick={() => selectTab("returns")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "returns"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <RotateCcw size={18} />
                <span>Returns & Refunds</span>
              </div>
              {pendingReturnsCount > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "returns"
                      ? "bg-white text-blue-700"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                  }`}
                >
                  {pendingReturnsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTab("financials")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "financials"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <DollarSign size={18} />
                <span>Financials & Payouts</span>
              </div>
              {pendingSettlementsCount > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "financials"
                      ? "bg-white text-blue-700"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {pendingSettlementsCount}
                </span>
              )}
            </button>

            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 pt-4 mb-2">
              Catalogue &amp; Content
            </p>

            <button
              onClick={() => selectTab("products")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "products"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Package size={18} />
                <span>Products (USD)</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{adminProducts.length}</span>
            </button>

            <button
              onClick={() => selectTab("blogs")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "blogs"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <BookOpen size={18} />
                <span>Blogs &amp; SEO</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{adminArticles.length}</span>
            </button>

            <button
              onClick={() => selectTab("media")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "media"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <ImageIcon size={18} />
                <span>Media Library</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{adminMediaTotal}</span>
            </button>

            <button
              onClick={() => selectTab("customers")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "customers"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Users size={18} />
                <span>Customers CRM</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{adminCustomers.length}</span>
            </button>

            <button
              onClick={() => selectTab("pets")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "pets"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <PawPrint size={18} />
                <span>Registered Pets</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{adminPets.length}</span>
            </button>

            <button
              onClick={() => selectTab("orders")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "orders"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={18} />
                <span>Orders</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{orders.length}</span>
            </button>

            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 pt-4 mb-2">
              Partners & Providers
            </p>

            <button
              onClick={() => selectTab("vets")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "vets"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Stethoscope size={18} />
                <span>Veterinarians</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{vets.length}</span>
            </button>

            <button
              onClick={() => selectTab("vendors")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "vendors"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Store size={18} />
                <span>Shop Vendors</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{vendors.length}</span>
            </button>

            <button
              onClick={() => selectTab("agents")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "agents"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Users size={18} />
                <span>Adoption Agents</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{agents.length}</span>
            </button>

            <button
              onClick={() => selectTab("delivery")}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "delivery"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Truck size={18} />
                <span>Delivery Fleet</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{deliveryPartners.length}</span>
            </button>
        </nav>

        {/* Footer Admin Info & Logout (pinned bottom of sidebar) */}
        <div className="shrink-0 p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-slate-700 to-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              AD
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">
                Super Administrator
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {(() => {
                  try {
                    return JSON.parse(localStorage.getItem("admin") || "{}")?.email || "amishbuiltbuildings@gmail.com";
                  } catch {
                    return "amishbuiltbuildings@gmail.com";
                  }
                })()}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              clearRoleSession("admin");
              window.location.href = "/admin/login";
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl transition text-xs font-bold border border-rose-200/60 dark:border-rose-900/30"
          >
            <Power size={14} /> Exit Admin Console
          </button>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================= */}
      <main className="flex-1 flex flex-col min-w-0 h-[100dvh] overflow-y-auto bg-slate-50 dark:bg-slate-950">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 shrink-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="mt-0.5 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 lg:hidden shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black font-sora tracking-tight text-slate-900 dark:text-white capitalize truncate">
                  {activeTab === "overview" ? "Dashboard Overview" : `${activeTab} Management`}
                </h1>
                <Badge variant="outline" className="text-[10px] font-bold text-blue-600 border-blue-200">
                  LIVE
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 hidden sm:block">
                System monitoring, partner authorizations, order flows, and automated payouts.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Search within active tab table */}
            {activeTab !== "overview" && activeTab !== "financials" && (
              <div className="relative flex-1 min-w-[160px] sm:flex-none sm:w-56 md:w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder={`Search ${activeTab}...`}
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition"
                />
              </div>
            )}

            {/* Live Session Countdown Pill (click to extend 1 hour) */}
            <button
              onClick={handleExtendSession}
              title="Click to extend session by 1 hour"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                sessionRemainingMs <= 120000
                  ? "bg-amber-50 border-amber-300 text-amber-800 animate-pulse"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:border-brand-600 hover:text-brand-600"
              }`}
            >
              <Clock size={13} />
              <span>Session {formatCountdown(sessionRemainingMs)}</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
            >
              <ExternalLink size={13} /> Live Site
            </a>

            {/* Refresh Button */}
            <button
              onClick={loadDashboardData}
              disabled={refreshing}
              className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition border border-slate-200/80 dark:border-slate-700 flex items-center justify-center"
              title="Refresh Dashboard Data"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin text-blue-600" : ""} />
            </button>

            {/* Tab-Specific Primary & Export Action Buttons */}
            {activeTab === "overview" && (
              <button
                onClick={exportOrdersCSV}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition-all hover:scale-[1.02]"
              >
                <Download size={15} /> Export Orders CSV
              </button>
            )}

            {activeTab === "financials" && (
              <button
                onClick={exportTransactionsCSV}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
              >
                <Download size={15} /> Export Transactions CSV
              </button>
            )}

            {activeTab === "returns" && (
              <button
                onClick={exportReturnsCSV}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition-all hover:scale-[1.02]"
              >
                <Download size={15} /> Export Returns CSV
              </button>
            )}

            {activeTab === "vets" && (
              <div className="flex items-center gap-2">
                <button
                  onClick={exportVetsCSV}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  onClick={() => setShowAddVet(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
                >
                  <Plus size={16} /> Add Veterinarian
                </button>
              </div>
            )}

            {activeTab === "agents" && (
              <div className="flex items-center gap-2">
                <button
                  onClick={exportAgentsCSV}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  onClick={() => setShowAddAgent(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
                >
                  <Plus size={16} /> Add Adoption Agent
                </button>
              </div>
            )}

            {activeTab === "vendors" && (
              <div className="flex items-center gap-2">
                <button
                  onClick={exportVendorsCSV}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  onClick={() => setShowAddVendor(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
                >
                  <Plus size={16} /> Add Shop Vendor
                </button>
              </div>
            )}

            {activeTab === "delivery" && (
              <div className="flex items-center gap-2">
                <button
                  onClick={exportDeliveryCSV}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  onClick={() => setShowAddDelivery(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
                >
                  <Plus size={16} /> Add Delivery Partner
                </button>
              </div>
            )}
          </div>
        </header>

        {/* 2-Minute Session Expiry Warning Banner */}
        {sessionRemainingMs > 0 && sessionRemainingMs <= 120000 && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            <span className="flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-600" />
              Your admin session expires in <strong>{formatCountdown(sessionRemainingMs)}</strong>. Save your work or extend now.
            </span>
            <button
              onClick={handleExtendSession}
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
            >
              Extend 1 Hour
            </button>
          </div>
        )}

        {/* Content Container */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 lg:space-y-8 flex-1">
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
                {/* Gross Revenue */}
                <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 text-white shadow-xl shadow-blue-500/10">
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-200">
                        Total Gross Revenue
                      </span>
                      <div className="p-2 bg-white/15 backdrop-blur-md rounded-xl">
                        <DollarSign size={18} />
                      </div>
                    </div>
                    <p className="text-3xl font-black font-sora tracking-tight">
                      ${(stats.totalRevenue || financialOverview?.totalGrossRevenue || 0).toLocaleString()}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-blue-100 font-medium">
                      <TrendingUp size={14} className="text-emerald-300" />
                      <span>{financialOverview?.paidTransactionsCount || stats.ordersCount || 0} paid checkouts</span>
                    </div>
                  </div>
                  {/* Decorative backdrop glow */}
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                </div>

                {/* Total Vets */}
                <div className="relative overflow-hidden rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Verified Doctors
                    </span>
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
                      <Stethoscope size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats.vetsCount || vets.length}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Telehealth & clinical consultations
                  </p>
                </div>

                {/* Total Vendors */}
                <div className="relative overflow-hidden rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Merchant Shops
                    </span>
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 rounded-xl">
                      <Store size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats.vendorsCount || vendors.length}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Pet store retail suppliers
                  </p>
                </div>

                {/* Total Agents */}
                <div className="relative overflow-hidden rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Field Agents
                    </span>
                    <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 rounded-xl">
                      <Users size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats.agentsCount || agents.length}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    Adoption & breeding coordinators
                  </p>
                </div>
              </div>

              {/* Secondary Breakdown & Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Platform Activity Pulse */}
                <div className="lg:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <h3 className="font-extrabold text-base font-sora text-slate-900 dark:text-white">
                        Marketplace Operations Matrix
                      </h3>
                      <p className="text-xs text-slate-500">Live platform volume breakdown across all verticals</p>
                    </div>
                    <Badge variant="secondary" className="text-xs font-semibold">
                      Auto-synced
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Orders Handled</span>
                      <span className="text-2xl font-black font-sora text-slate-800 dark:text-white mt-1 block">
                        {stats.ordersCount}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Pets Registered</span>
                      <span className="text-2xl font-black font-sora text-slate-800 dark:text-white mt-1 block">
                        {stats.petsCount}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Active Returns</span>
                      <span className="text-2xl font-black font-sora text-amber-600 mt-1 block">
                        {pendingReturnsCount}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-750">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Delivery Fleet</span>
                      <span className="text-2xl font-black font-sora text-blue-600 mt-1 block">
                        {deliveryPartners.length}
                      </span>
                    </div>
                  </div>

                  {/* Financial Retained Snapshot */}
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50/80 to-indigo-50/80 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-100 dark:border-blue-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold text-blue-900 dark:text-blue-300 block">
                        Retained Platform Commissions
                      </span>
                      <span className="text-2xl font-black font-sora text-blue-700 dark:text-blue-400">
                        ${(financialOverview?.totalPlatformCommission ?? 0).toLocaleString()}
                      </span>
                      <p className="text-[11px] text-blue-600/80 dark:text-blue-400/80 mt-0.5">
                        Direct platform margin after provider disbursements
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveTab("financials")}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto shrink-0"
                    >
                      Inspect Ledgers <ArrowUpRight size={14} />
                    </button>
                  </div>
                </div>

                {/* Quick Action Shortcuts */}
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-extrabold text-base font-sora text-slate-900 dark:text-white">
                    Quick Operational Tasks
                  </h3>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => setActiveTab("returns")}
                      className="flex items-center justify-between w-full p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 group-hover:scale-110 transition-transform">
                          <RotateCcw size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Review Returns Queue</p>
                          <p className="text-[10px] text-slate-400">{pendingReturnsCount} pending review</p>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                      onClick={() => setActiveTab("financials")}
                      className="flex items-center justify-between w-full p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 group-hover:scale-110 transition-transform">
                          <DollarSign size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Disburse Settlements</p>
                          <p className="text-[10px] text-slate-400">{pendingSettlementsCount} in queue</p>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                      onClick={() => setShowAddVet(true)}
                      className="flex items-center justify-between w-full p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 group-hover:scale-110 transition-transform">
                          <Plus size={16} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Onboard New Doctor</p>
                          <p className="text-[10px] text-slate-400">KYC license verification</p>
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 2. VETERINARIANS TAB */}
          {/* ========================================================= */}
          {activeTab === "vets" && (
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
                      <th className="p-4 pl-6">Doctor Profile</th>
                      <th className="p-4">Contact Info</th>
                      <th className="p-4">Experience</th>
                      <th className="p-4">Verification Docs</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(vets, ["name", "email", "mobile"]).map((v) => (
                      <tr
                        key={v._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={v.photo || "/placeholder.svg"}
                              alt={v.name}
                              className="w-10 h-10 object-cover rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs"
                            />
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white">{v.name}</p>
                              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold uppercase">
                                Registered Vet
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-800 dark:text-slate-200">{v.email}</p>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{v.mobile}</p>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-bold text-[11px]">
                            {v.experience} Years
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} - ID Proof`, path: v.idProof })}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center gap-1"
                              >
                                <FileText size={13} /> ID
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} - Medical License`, path: v.license })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold transition flex items-center gap-1"
                              >
                                <ShieldCheck size={13} /> License
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => handleDeleteVet(v._id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                            title="Delete Veterinarian"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {vets.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          No veterinarians found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 3. AGENTS TAB */}
          {/* ========================================================= */}
          {activeTab === "agents" && (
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
                      <th className="p-4 pl-6">Agent Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Phone</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Documents</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(agents, ["name", "email", "phone"]).map((a) => (
                      <tr
                        key={a._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6 font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
                              {a.name.slice(0, 2).toUpperCase()}
                            </div>
                            <span>{a.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300">{a.email}</td>
                        <td className="p-4 font-mono text-slate-500">{a.phone || "—"}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                              a.status === "active"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/30"
                            }`}
                          >
                            {a.status || "Active"}
                          </span>
                        </td>
                        <td className="p-4">
                          {a.idProof && (
                            <button
                              onClick={() => setShowDocModal({ title: `${a.name} ID Proof`, path: a.idProof })}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center gap-1"
                            >
                              <FileText size={13} /> View ID
                            </button>
                          )}
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => handleDeleteAgent(a._id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                            title="Delete Agent"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {agents.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-12 text-center text-slate-400">
                          No adoption agents registered.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 4. VENDORS TAB */}
          {/* ========================================================= */}
          {activeTab === "vendors" && (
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
                      <th className="p-4 pl-6">Shop Details</th>
                      <th className="p-4">Contact</th>
                      <th className="p-4">Origin</th>
                      <th className="p-4">Status & Switch</th>
                      <th className="p-4">Documents</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(vendors, ["shopName", "name", "email", "mobile"]).map((v) => (
                      <tr
                        key={v._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center font-bold text-sm">
                              <Store size={20} />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 dark:text-white text-sm">
                                {v.shopName || "Store Merchant"}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Rep: {v.name} • Est. {v.shopSince ? new Date(v.shopSince).getFullYear() : "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-800 dark:text-slate-200">{v.email}</p>
                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{v.mobile}</p>
                        </td>
                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold uppercase text-[10px]">
                            {v.submitBy || "Direct"}
                          </span>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => handleToggleVendorStatus(v)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition border ${
                              v.status === "active"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30"
                                : "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/30"
                            }`}
                          >
                            <Power size={12} />
                            {v.status || "Active"}
                          </button>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} - ID Proof`, path: v.idProof })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                title="View ID"
                              >
                                <FileText size={15} />
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} - Shop License`, path: v.license })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                title="View License"
                              >
                                <ShieldCheck size={15} />
                              </button>
                            )}
                            {v.shopDocs && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} - Documents`, path: v.shopDocs })}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                title="View Shop Docs"
                              >
                                <Eye size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => handleDeleteVendor(v._id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                            title="Delete Vendor"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {vendors.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-12 text-center text-slate-400">
                          No store vendors registered.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 5. DELIVERY PARTNERS TAB */}
          {/* ========================================================= */}
          {activeTab === "delivery" && (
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
                      <th className="p-4 pl-6">Rider / Driver</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Phone</th>
                      <th className="p-4">Status & Switch</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(deliveryPartners, ["name", "email", "phone"]).map((dp: any) => (
                      <tr
                        key={dp._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                              <Truck size={15} />
                            </div>
                            <span className="font-bold text-slate-900 dark:text-white">{dp.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300">{dp.email}</td>
                        <td className="p-4 font-mono text-slate-500">{dp.phone || "—"}</td>
                        <td className="p-4">
                          <button
                            onClick={() => handleToggleDeliveryStatus(dp)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition border ${
                              dp.status === "active"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30"
                                : "bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/30"
                            }`}
                          >
                            <Power size={12} />
                            {dp.status || "Active"}
                          </button>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => handleDeleteDelivery(dp._id)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                            title="Delete Partner"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {deliveryPartners.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          No delivery partners onboarded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 6. FINANCIALS & SETTLEMENTS TAB */}
          {/* ========================================================= */}
          {activeTab === "financials" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              {/* Financial Hero KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Gross GMV</p>
                    <p className="text-2xl font-black font-sora text-slate-900 dark:text-white mt-1">
                      ${(financialOverview?.totalGrossRevenue ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                      {financialOverview?.paidTransactionsCount ?? payments.length} settled checkouts
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center font-bold text-xl">
                    $
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Platform Commission</p>
                    <p className="text-2xl font-black font-sora text-blue-600 dark:text-blue-400 mt-1">
                      ${(financialOverview?.totalPlatformCommission ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Direct platform net retained fee</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center">
                    <TrendingUp size={22} />
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Provider Payouts</p>
                    <p className="text-2xl font-black font-sora text-emerald-600 dark:text-emerald-400 mt-1">
                      ${(financialOverview?.totalProviderPayable ?? financialOverview?.totalProviderEarnings ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">In vendor/vet ledgers</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                    <ShieldCheck size={22} />
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Customer Refunds</p>
                    <p className="text-2xl font-black font-sora text-rose-600 dark:text-rose-400 mt-1">
                      ${(financialOverview?.totalRefundAmount ?? financialOverview?.totalRefunded ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Reversed via Razorpay gateway</p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center">
                    <AlertCircle size={22} />
                  </div>
                </div>
              </div>

              {/* Financial Sub-Navigation Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFinancialSubTab("transactions")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      financialSubTab === "transactions"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <DollarSign size={14} /> Transaction Report
                    <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-mono">
                      {payments.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setFinancialSubTab("settlements")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      financialSubTab === "settlements"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <ShieldCheck size={14} /> Provider Settlements
                    {pendingSettlementsCount > 0 && (
                      <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-amber-100 text-amber-800 font-mono">
                        {pendingSettlementsCount}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setFinancialSubTab("ledgers")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      financialSubTab === "ledgers"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <FileText size={14} /> Audit Ledgers
                  </button>

                  <button
                    onClick={() => setFinancialSubTab("commissions")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                      financialSubTab === "commissions"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <Sparkles size={14} /> Commission Rules
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {financialSubTab === "transactions" && (
                    <button
                      onClick={exportTransactionsCSV}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                    >
                      <Download size={14} /> Download Transactions CSV
                    </button>
                  )}
                  {financialSubTab === "settlements" && (
                    <button
                      onClick={exportSettlementsCSV}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                    >
                      <Download size={14} /> Download Settlements CSV
                    </button>
                  )}
                  {financialSubTab === "ledgers" && (
                    <button
                      onClick={exportLedgersCSV}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs shadow-xs transition"
                    >
                      <Download size={14} /> Download Ledgers CSV
                    </button>
                  )}
                </div>
              </div>

              {/* 1. TRANSACTION REPORT TABLE */}
              {financialSubTab === "transactions" && (
                <div className="space-y-4">
                  {/* Transaction Search & Filters Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                      <input
                        type="text"
                        placeholder="Search Txn ID, Order ID, Customer Name, Email..."
                        value={transactionSearch}
                        onChange={(e) => setTransactionSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
                        <span className="px-2 text-slate-400">Module:</span>
                        {["ALL", "Order", "Vet", "Agent"].map((mod) => (
                          <button
                            key={mod}
                            onClick={() => setTransactionModuleFilter(mod)}
                            className={`px-2.5 py-1 rounded-lg transition ${
                              transactionModuleFilter === mod
                                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100"
                            }`}
                          >
                            {mod}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] font-bold">
                        <span className="px-2 text-slate-400">Status:</span>
                        {["ALL", "PAID", "PENDING", "REFUNDED"].map((st) => (
                          <button
                            key={st}
                            onClick={() => setTransactionStatusFilter(st)}
                            className={`px-2.5 py-1 rounded-lg transition ${
                              transactionStatusFilter === st
                                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100"
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Transactions Table */}
                  <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="p-4 pl-6">Transaction / Reference</th>
                            <th className="p-4">Customer</th>
                            <th className="p-4">Module</th>
                            <th className="p-4">Gross Total</th>
                            <th className="p-4">Platform Fee</th>
                            <th className="p-4">Provider Net</th>
                            <th className="p-4">Method & Status</th>
                            <th className="p-4">Date</th>
                            <th className="p-4 pr-6 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                          {filteredPayments.map((p) => (
                            <tr
                              key={p._id}
                              className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="p-4 pl-6">
                                <p className="font-mono font-bold text-slate-900 dark:text-white text-xs">
                                  #{p._id ? p._id.slice(-8).toUpperCase() : "TXN"}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {p.razorpayOrderId || p.razorpayPaymentId || "Direct Gateway"}
                                </p>
                              </td>
                              <td className="p-4">
                                <p className="font-bold text-slate-800 dark:text-slate-200">
                                  {p.userId?.firstName ? `${p.userId.firstName} ${p.userId.lastName || ""}` : p.customer?.name || "Customer"}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  {p.userId?.phone || p.customer?.phone || p.userId?.email || "—"}
                                </p>
                              </td>
                              <td className="p-4">
                                <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-md uppercase bg-blue-50 text-blue-700 dark:bg-blue-950/40 border border-blue-200/60">
                                  {p.module || "Order"}
                                </span>
                              </td>
                              <td className="p-4 font-black font-sora text-sm text-slate-900 dark:text-white">
                                ${(p.grossAmount || p.amount || 0).toLocaleString()}
                              </td>
                              <td className="p-4 font-semibold text-rose-500">
                                +${(p.platformCommission || 0).toLocaleString()}
                              </td>
                              <td className="p-4 font-bold text-emerald-600 dark:text-emerald-400">
                                ${(p.providerAmount || 0).toLocaleString()}
                              </td>
                              <td className="p-4">
                                <div className="flex flex-col gap-1">
                                  <span
                                    className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full uppercase inline-flex items-center w-fit ${
                                      p.status === "PAID"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : p.status === "REFUNDED"
                                        ? "bg-purple-50 text-purple-700 border border-purple-200"
                                        : "bg-amber-50 text-amber-700 border border-amber-200"
                                    }`}
                                  >
                                    {p.status || "PAID"}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {p.paymentMethod || "Online"}
                                  </span>
                                </div>
                              </td>
                              <td className="p-4 text-slate-500 text-[11px]">
                                {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"}
                              </td>
                              <td className="p-4 pr-6 text-right">
                                <button
                                  onClick={() => setSelectedTransactionDetail(p)}
                                  className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl transition"
                                  title="View Transaction Breakdown"
                                >
                                  <Eye size={15} />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {filteredPayments.length === 0 && (
                            <tr>
                              <td colSpan={9} className="p-12 text-center text-slate-400">
                                No transactions found matching the selected filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. PROVIDER SETTLEMENTS */}
              {financialSubTab === "settlements" && (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-base font-extrabold font-sora text-slate-900 dark:text-white">
                        Provider Settlement Queue
                      </h3>
                      <p className="text-xs text-slate-500">
                        Disbursement approvals with automated hold-period evaluation
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800">
                          <th className="p-4 pl-6">Provider</th>
                          <th className="p-4">Type</th>
                          <th className="p-4">Payable Amount</th>
                          <th className="p-4">Hold Release</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 pr-6 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                        {settlements.map((s: any) => (
                          <tr
                            key={s._id}
                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="p-4 pl-6 font-bold text-slate-900 dark:text-white">
                              {s.providerId?.name || s.providerId?.shopName || s.providerId?._id || "Verified Provider"}
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                                {s.providerType}
                              </span>
                            </td>
                            <td className="p-4 font-black font-sora text-sm text-emerald-600 dark:text-emerald-400">
                              ${(s.netPayableAmount ?? s.amount ?? 0).toLocaleString()}
                            </td>
                            <td className="p-4 text-slate-500 text-[11px]">
                              {s.eligibleAt ? new Date(s.eligibleAt).toLocaleDateString() : "—"}
                            </td>
                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                                  s.status === "PAID"
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30"
                                    : s.status === "ELIGIBLE"
                                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/30"
                                    : "bg-amber-50 text-amber-700 dark:bg-amber-950/30"
                                }`}
                              >
                                {s.status}
                              </span>
                            </td>
                            <td className="p-4 pr-6 text-right">
                              {s.status !== "PAID" ? (
                                <button
                                  onClick={() => handleProcessSettlement(s._id)}
                                  disabled={loading}
                                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
                                >
                                  Disburse
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400 font-semibold">Disbursed ✓</span>
                              )}
                            </td>
                          </tr>
                        ))}
                        {settlements.length === 0 && (
                          <tr>
                            <td colSpan={6} className="p-12 text-center text-slate-400">
                              No pending settlements in queue.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 3. AUDIT LEDGERS */}
              {financialSubTab === "ledgers" && (
                <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                    <div>
                      <h3 className="text-base font-extrabold font-sora text-slate-900 dark:text-white">
                        Immutable Practice & Store Ledgers
                      </h3>
                      <p className="text-xs text-slate-500">
                        Double-entry ledger audit trail across all merchants, vets, and coordinators
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          <th className="p-4 pl-6">Entry Type</th>
                          <th className="p-4">Gross Amount</th>
                          <th className="p-4">Platform Cut</th>
                          <th className="p-4">Net Credit</th>
                          <th className="p-4">Balance After</th>
                          <th className="p-4">Date</th>
                          <th className="p-4 pr-6 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                        {ledgerEntries.map((l: any) => (
                          <tr
                            key={l._id}
                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="p-4 pl-6">
                              <p className="font-bold text-slate-900 dark:text-white uppercase text-[11px]">{l.type}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{l.referenceId || "Transaction"}</p>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-300">
                              ${(l.grossAmount || 0).toLocaleString()}
                            </td>
                            <td className="p-4 text-rose-500 font-semibold">
                              -${(l.platformFee || 0).toLocaleString()}
                            </td>
                            <td className="p-4 font-black font-sora text-sm text-emerald-600 dark:text-emerald-400">
                              ${(l.netAmount || 0).toLocaleString()}
                            </td>
                            <td className="p-4 font-mono text-slate-600 dark:text-slate-300">
                              ${(l.balanceAfter || 0).toLocaleString()}
                            </td>
                            <td className="p-4 text-slate-500 text-[11px]">
                              {l.createdAt ? new Date(l.createdAt).toLocaleDateString() : "—"}
                            </td>
                            <td className="p-4 pr-6 text-right">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                  l.status === "CONFIRMED"
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                                    : "bg-amber-50 text-amber-700 dark:bg-amber-950/40"
                                }`}
                              >
                                {l.status || "CONFIRMED"}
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
              )}

              {/* 4. COMMISSION ENGINE */}
              {financialSubTab === "commissions" && (
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
                  <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-4">
                    <div>
                      <h3 className="text-base font-extrabold font-sora text-slate-900 dark:text-white">
                        Marketplace Commission Engine
                      </h3>
                      <p className="text-xs text-slate-500">
                        Configure automated commission splits and flat handling fees across modules
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {commissionConfigs.map((config: any) => (
                      <div
                        key={config._id}
                        className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-750 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 relative group"
                      >
                        <div className="flex justify-between items-start">
                          <span className="px-2.5 py-1 text-[10px] font-extrabold rounded-md uppercase bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                            {config.module}
                          </span>
                          <button
                            onClick={() => setEditingCommission(config)}
                            className="text-xs text-blue-600 dark:text-blue-400 font-bold hover:underline"
                          >
                            Edit
                          </button>
                        </div>

                        <div>
                          <p className="text-3xl font-black font-sora text-slate-900 dark:text-white">
                            {config.commissionPercentage}%
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Base Fee: ${config.fixedFee || 0}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700 flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Rule Status</span>
                          <span className={`font-bold ${config.isActive ? "text-emerald-600" : "text-rose-500"}`}>
                            {config.isActive ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 7. RETURNS & REFUNDS TAB */}
          {/* ========================================================= */}
          {activeTab === "returns" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Header Stats Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-3xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-amber-700 uppercase block">Pending Review</span>
                    <span className="text-2xl font-black font-sora text-amber-900 dark:text-amber-300">
                      {adminReturns.filter((r) => r.status === "RETURN_REQUESTED").length}
                    </span>
                  </div>
                  <div className="p-3 bg-amber-100 dark:bg-amber-900/50 rounded-2xl text-amber-700">
                    <Clock size={20} />
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-blue-50/80 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-blue-700 uppercase block">Pickups in Transit</span>
                    <span className="text-2xl font-black font-sora text-blue-900 dark:text-blue-300">
                      {adminReturns.filter((r) => ["PICKUP_ASSIGNED", "PICKED_UP"].includes(r.status)).length}
                    </span>
                  </div>
                  <div className="p-3 bg-blue-100 dark:bg-blue-900/50 rounded-2xl text-blue-700">
                    <Truck size={20} />
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/30 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">Refunds Completed</span>
                    <span className="text-2xl font-black font-sora text-emerald-900 dark:text-emerald-300">
                      {adminReturns.filter((r) => r.status === "REFUNDED").length}
                    </span>
                  </div>
                  <div className="p-3 bg-emerald-100 dark:bg-emerald-900/50 rounded-2xl text-emerald-700">
                    <CheckCircle2 size={20} />
                  </div>
                </div>
              </div>

              {/* Status Filter Badges */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                {[
                  { key: "ALL", label: "All Returns" },
                  { key: "RETURN_REQUESTED", label: "Requested" },
                  { key: "RETURN_APPROVED", label: "Approved" },
                  { key: "PICKUP_ASSIGNED", label: "Pickup Assigned" },
                  { key: "PICKED_UP", label: "Picked Up" },
                  { key: "RETURN_RECEIVED", label: "Received" },
                  { key: "REFUNDED", label: "Refunded" },
                  { key: "RETURN_REJECTED", label: "Rejected" },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setReturnStatusFilter(f.key)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                      returnStatusFilter === f.key
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Returns Table */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="p-4 pl-6">Return Reference</th>
                        <th className="p-4">Customer</th>
                        <th className="p-4">Vendor</th>
                        <th className="p-4">Item & Reason</th>
                        <th className="p-4">Refund Amount</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                      {adminReturns
                        .filter((r) => {
                          if (returnStatusFilter !== "ALL" && r.status !== returnStatusFilter) return false;
                          if (tableSearch) {
                            const s = tableSearch.toLowerCase();
                            const matchesOrder = (r.orderNumber || "").toLowerCase().includes(s);
                            const matchesCust = (r.customer?.name || "").toLowerCase().includes(s);
                            const matchesPhone = (r.customer?.phone || "").toLowerCase().includes(s);
                            if (!matchesOrder && !matchesCust && !matchesPhone) return false;
                          }
                          return true;
                        })
                        .map((ret) => (
                          <tr
                            key={ret._id}
                            className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="p-4 pl-6">
                              <span className="font-mono font-bold text-slate-900 dark:text-white block text-[11px]">
                                #{ret._id.slice(-8).toUpperCase()}
                              </span>
                              <span className="text-[10px] text-slate-400">Order #{ret.orderNumber || "—"}</span>
                            </td>

                            <td className="p-4">
                              <p className="font-bold text-slate-900 dark:text-white">{ret.customer?.name || "Customer"}</p>
                              <p className="text-slate-400 text-[11px] font-mono">{ret.customer?.phone || "—"}</p>
                            </td>

                            <td className="p-4">
                              <p className="font-bold text-slate-800 dark:text-slate-200">
                                {ret.vendorId?.shopName || ret.vendorId?.name || "Vendor"}
                              </p>
                              <p className="text-[11px] text-slate-400">{ret.vendorId?.email}</p>
                            </td>

                            <td className="p-4 space-y-1">
                              {ret.items?.map((item: any, iIdx: number) => (
                                <div key={iIdx} className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                                  <span className="text-slate-400 font-mono text-[10px]">x{item.quantity}</span>
                                </div>
                              ))}
                              <span className="text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-md inline-block font-semibold">
                                {(ret.items?.[0]?.reason || "OTHER").replace(/_/g, " ")}
                              </span>
                            </td>

                            <td className="p-4 font-black font-sora text-sm text-blue-600 dark:text-blue-400">
                              ${ret.totalRefundAmount?.toLocaleString() || 0}
                            </td>

                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-block border ${
                                  ret.status === "REFUNDED"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800"
                                    : ret.status === "RETURN_REJECTED"
                                    ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800"
                                    : ret.status === "RETURN_APPROVED"
                                    ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:border-blue-800"
                                    : ret.status === "RETURN_RECEIVED"
                                    ? "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:border-teal-800"
                                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800"
                                }`}
                              >
                                {ret.status.replace(/_/g, " ")}
                              </span>
                              {ret.pickup?.deliveryPartner && (
                                <span className="block text-[10px] text-slate-400 mt-1">
                                  Agent: {ret.pickup.deliveryPartner.name}
                                </span>
                              )}
                            </td>

                            <td className="p-4 pr-6 text-right">
                              <button
                                onClick={() => setSelectedReturnDetail(ret)}
                                className="px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-xl font-bold text-xs transition inline-flex items-center gap-1"
                              >
                                <Eye size={13} /> Manage
                              </button>
                            </td>
                          </tr>
                        ))}

                      {adminReturns.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-12 text-center text-slate-400">
                            No return requests logged on the platform yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= PET CONTEST ENTRIES TAB ================= */}
          {activeTab === "contest" && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Trophy className="text-brand-600" size={22} /> America&apos;s Cutest Pet Contest Entries
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    All submitted pets from /pet-contest — review photos, contact emails, vote counts, and pick giveaway winners.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={openCreateContestEntry}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold hover:bg-brand-700 transition"
                  >
                    <Plus size={14} /> Add Entry
                  </button>
                  <button
                    onClick={handleExportContestCSV}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition"
                  >
                    <Download size={14} /> Export Contest CSV
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/80 dark:bg-slate-800/40 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
                        <th className="p-4 pl-6">Pet</th>
                        <th className="p-4">Owner &amp; Email</th>
                        <th className="p-4">City &amp; State</th>
                        <th className="p-4">Story</th>
                        <th className="p-4">Votes</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                      {filterList(contestEntries, ["petName", "ownerName", "email", "cityState", "story"]).map((entry) => (
                        <tr key={entry._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-4 pl-6">
                            <div className="flex items-center gap-3">
                              <img
                                src={entry.photoUrl || "/placeholder.svg"}
                                alt={entry.petName}
                                onClick={() => setSelectedContestEntry(entry)}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200 cursor-pointer hover:scale-105 transition"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedContestEntry(entry)}
                                  className="font-bold text-slate-900 dark:text-white hover:text-brand-600 text-left"
                                >
                                  {entry.petName}
                                </button>
                                <span className="text-[10px] text-slate-400">
                                  {entry.createdAt ? new Date(entry.createdAt).toLocaleDateString() : ""}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-slate-800 dark:text-slate-200">{entry.ownerName}</p>
                            <p className="text-[11px] text-slate-500">{entry.email}</p>
                          </td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">{entry.cityState}</td>
                          <td className="p-4 max-w-xs">
                            <p className="line-clamp-2 text-slate-600 dark:text-slate-300">{entry.story}</p>
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1 font-bold text-brand-600">
                              <Heart size={13} className="fill-brand-600" /> {entry.votes || 0}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                entry.status === "winner"
                                  ? "bg-amber-100 text-amber-800"
                                  : entry.status === "hidden"
                                    ? "bg-slate-100 text-slate-500"
                                    : "bg-green-100 text-green-700"
                              }`}
                            >
                              {entry.status === "winner" ? "🏆 Winner" : entry.status || "approved"}
                            </span>
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setSelectedContestEntry(entry)}
                                title="View Full Pet Details"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] transition"
                              >
                                <Eye size={12} /> Details
                              </button>
                              <button
                                onClick={() => openEditContestEntry(entry)}
                                title="Edit Contest Entry"
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                <Pencil size={12} />
                              </button>
                              <button
                                onClick={() =>
                                  handleContestStatusChange(entry._id, entry.status === "winner" ? "approved" : "winner")
                                }
                                title="Mark as Winner"
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] transition"
                              >
                                {entry.status === "winner" ? "Unmark" : "🏆 Winner"}
                              </button>
                              <button
                                onClick={() =>
                                  handleContestStatusChange(entry._id, entry.status === "hidden" ? "approved" : "hidden")
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition"
                              >
                                {entry.status === "hidden" ? "Show" : "Hide"}
                              </button>
                              <button
                                onClick={() => handleDeleteContestEntry(entry._id)}
                                title="Delete Entry"
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {contestEntries.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-12 text-center text-slate-400">
                            No Pet Contest entries submitted yet. Entries from /pet-contest will appear here automatically.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================= EXECUTIVE CATALOGUE, BLOGS, MEDIA, CRM, PETS & ORDERS TABS ================= */}
          {(activeTab === "products" || activeTab === "blogs" || activeTab === "media" || activeTab === "customers" || activeTab === "pets" || activeTab === "orders") && (
            <AdminExecutiveTabs
              activeTab={activeTab}
              products={adminProducts}
              setProducts={setAdminProducts}
              articles={adminArticles}
              setArticles={setAdminArticles}
              mediaAssets={adminMedia}
              mediaTotal={adminMediaTotal}
              setMediaAssets={setAdminMedia}
              customers={adminCustomers}
              setCustomers={setAdminCustomers}
              pets={adminPets}
              setPets={setAdminPets}
              orders={orders}
              setOrders={setOrders}
              onDownloadCSV={downloadCSV}
              onRefresh={loadDashboardData}
            />
          )}
        </div>
      </main>

      {/* ========================================================= */}
      {/* MODALS */}
      {/* ========================================================= */}

      {/* PET CONTEST ADD / EDIT MODAL */}
      {showContestEditModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowContestEditModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveContestEntry}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold">{editingContestId ? "Edit Pet Contest Entry" : "Add Pet Contest Entry"}</h3>
              <button type="button" onClick={() => setShowContestEditModal(false)}><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Pet Name" value={contestForm.petName} onChange={(e) => setContestForm({ ...contestForm, petName: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <input required placeholder="Owner Name" value={contestForm.ownerName} onChange={(e) => setContestForm({ ...contestForm, ownerName: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input required type="email" placeholder="Owner Email" value={contestForm.email} onChange={(e) => setContestForm({ ...contestForm, email: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <input required placeholder="City & State" value={contestForm.cityState} onChange={(e) => setContestForm({ ...contestForm, cityState: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input type="number" placeholder="Votes" value={contestForm.votes} onChange={(e) => setContestForm({ ...contestForm, votes: e.target.value })} className="rounded-lg border px-3 py-2 text-sm" />
              <select value={contestForm.status} onChange={(e) => setContestForm({ ...contestForm, status: e.target.value })} className="rounded-lg border px-3 py-2 text-sm">
                <option value="approved">Approved</option>
                <option value="winner">🏆 Winner</option>
                <option value="hidden">Hidden</option>
              </select>
            </div>
            <ImageUploadField
              label="Pet Contest Photo"
              value={contestForm.photoUrl}
              onChange={(url) => setContestForm({ ...contestForm, photoUrl: url })}
              placeholder="Or paste Pet Photo URL (Cloudinary)"
            />
            <textarea required rows={3} placeholder="Pet Story" value={contestForm.story} onChange={(e) => setContestForm({ ...contestForm, story: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-600 text-white font-bold text-sm hover:bg-brand-700">
              {editingContestId ? "Save Changes" : "Create Entry"}
            </button>
          </form>
        </div>
      )}

      {/* PET CONTEST DETAILED INFO MODAL */}
      {selectedContestEntry && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedContestEntry(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Trophy className="text-brand-600" size={20} />
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {selectedContestEntry.petName}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    Entry ID: {selectedContestEntry._id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedContestEntry(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* High-res Pet Photo */}
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={selectedContestEntry.photoUrl || "/placeholder.svg"}
                  alt={selectedContestEntry.petName}
                  className="w-full max-h-[360px] object-contain bg-slate-100"
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black uppercase shadow-sm ${
                      selectedContestEntry.status === "winner"
                        ? "bg-amber-400 text-amber-950"
                        : selectedContestEntry.status === "hidden"
                          ? "bg-slate-700 text-white"
                          : "bg-green-600 text-white"
                    }`}
                  >
                    {selectedContestEntry.status === "winner"
                      ? "🏆 Giveaway Winner"
                      : selectedContestEntry.status === "hidden"
                        ? "Hidden / Under Review"
                        : "Approved & Live"}
                  </span>
                </div>
                <div className="absolute bottom-3 right-3 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-brand-600 shadow">
                  ♡ {selectedContestEntry.votes || 0} votes
                </div>
              </div>

              {/* Owner & Location Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Owner Name</span>
                  <p className="mt-1 font-bold text-slate-900 text-sm">{selectedContestEntry.ownerName}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Owner Email</span>
                  <p className="mt-1 font-bold text-brand-600 text-sm break-all">
                    <a href={`mailto:${selectedContestEntry.email}`} className="hover:underline">
                      {selectedContestEntry.email}
                    </a>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">City &amp; State</span>
                  <p className="mt-1 font-bold text-slate-900 text-sm">{selectedContestEntry.cityState}</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Submitted On</span>
                  <p className="mt-1 font-bold text-slate-900 text-sm">
                    {selectedContestEntry.createdAt
                      ? new Date(selectedContestEntry.createdAt).toLocaleString()
                      : "—"}
                  </p>
                </div>
                {selectedContestEntry.ownerPhone && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</span>
                    <p className="mt-1 font-bold text-slate-900 text-sm font-mono">{selectedContestEntry.ownerPhone}</p>
                  </div>
                )}
                {selectedContestEntry.userId && (
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">User Account ID</span>
                    <p className="mt-1 font-bold text-slate-700 text-xs font-mono">{selectedContestEntry.userId}</p>
                  </div>
                )}
              </div>

              {/* Full Story */}
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Why {selectedContestEntry.petName} Deserves to Win
                </span>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {selectedContestEntry.story}
                </p>
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <a
                  href={selectedContestEntry.photoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600"
                >
                  <ExternalLink size={13} /> Open Full Photo
                </a>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      handleContestStatusChange(
                        selectedContestEntry._id,
                        selectedContestEntry.status === "winner" ? "approved" : "winner"
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition"
                  >
                    {selectedContestEntry.status === "winner" ? "Unmark Winner" : "🏆 Mark as Winner"}
                  </button>
                  <button
                    onClick={() =>
                      handleContestStatusChange(
                        selectedContestEntry._id,
                        selectedContestEntry.status === "hidden" ? "approved" : "hidden"
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
                  >
                    {selectedContestEntry.status === "hidden" ? "Approve & Show" : "Hide Entry"}
                  </button>
                  <button
                    onClick={() => handleDeleteContestEntry(selectedContestEntry._id)}
                    className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. DOCUMENT PREVIEW MODAL */}
      <AnimatePresence>
        {showDocModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">{showDocModal.title}</h3>
                <button
                  onClick={() => setShowDocModal(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 flex justify-center bg-slate-50 dark:bg-slate-950">
                <img
                  src={showDocModal.path}
                  alt={showDocModal.title}
                  className="max-h-[500px] object-contain rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
                  onError={(e: any) => {
                    e.target.onerror = null;
                    e.target.src = "/placeholder.svg";
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. ADD VET MODAL */}
      <AnimatePresence>
        {showAddVet && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">Add Veterinarian</h3>
                <button
                  onClick={() => setShowAddVet(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddVet} className="p-6 space-y-4">
                <input
                  placeholder="Doctor's Full Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.name}
                  onChange={(e) => setVetForm({ ...vetForm, name: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.email}
                  onChange={(e) => setVetForm({ ...vetForm, email: e.target.value })}
                />
                <input
                  placeholder="Mobile Number"
                  required
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.mobile}
                  onChange={(e) => setVetForm({ ...vetForm, mobile: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="number"
                  placeholder="Experience (Years)"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.experience}
                  onChange={(e) => setVetForm({ ...vetForm, experience: e.target.value })}
                />

                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">ID Proof</label>
                    <input
                      type="file"
                      required
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                      onChange={(e) => setVetPhotos({ ...vetPhotos, idProof: e.target.files?.[0] })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Medical License</label>
                    <input
                      type="file"
                      required
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                      onChange={(e) => setVetPhotos({ ...vetPhotos, license: e.target.files?.[0] })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Profile Photo</label>
                    <input
                      type="file"
                      required
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                      onChange={(e) => setVetPhotos({ ...vetPhotos, photo: e.target.files?.[0] })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs transition shadow-md shadow-blue-500/20"
                >
                  {loading ? "Registering..." : "Add Veterinarian"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. ADD AGENT MODAL */}
      <AnimatePresence>
        {showAddAgent && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">Add Field Agent</h3>
                <button
                  onClick={() => setShowAddAgent(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddAgent} className="p-6 space-y-4">
                <input
                  placeholder="Agent Full Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={agentForm.name}
                  onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={agentForm.email}
                  onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                />
                <input
                  placeholder="Phone Number"
                  required
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={agentForm.phone}
                  onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="password"
                  placeholder="Set Portal Password"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={agentForm.password}
                  onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                />

                <div className="pt-2">
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">ID Proof</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setAgentPhotos({ ...agentPhotos, idProof: e.target.files?.[0] })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs transition shadow-md shadow-blue-500/20"
                >
                  {loading ? "Adding..." : "Add Agent"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. ADD VENDOR MODAL */}
      <AnimatePresence>
        {showAddVendor && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">Add Shop Vendor</h3>
                <button
                  onClick={() => setShowAddVendor(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddVendor} className="p-6 space-y-4">
                <input
                  placeholder="Representative Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                />
                <input
                  placeholder="Shop Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.shopName}
                  onChange={(e) => setVendorForm({ ...vendorForm, shopName: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Shop Email"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.email}
                  onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                />
                <input
                  placeholder="Contact Mobile Number"
                  required
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.mobile}
                  onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="date"
                  placeholder="Established Since"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.shopSince}
                  onChange={(e) => setVendorForm({ ...vendorForm, shopSince: e.target.value })}
                />

                <div className="space-y-2 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">ID Proof</label>
                    <input
                      type="file"
                      required
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                      onChange={(e) => setVendorPhotos({ ...vendorPhotos, idProof: e.target.files?.[0] })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Shop License</label>
                    <input
                      type="file"
                      required
                      className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                      onChange={(e) => setVendorPhotos({ ...vendorPhotos, license: e.target.files?.[0] })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs transition shadow-md shadow-blue-500/20"
                >
                  {loading ? "Adding..." : "Add Vendor"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. ADD DELIVERY PARTNER MODAL */}
      <AnimatePresence>
        {showAddDelivery && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">Add Delivery Partner</h3>
                <button
                  onClick={() => setShowAddDelivery(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleAddDelivery} className="p-6 space-y-4">
                <input
                  placeholder="Full Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.name}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, name: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.email}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, email: e.target.value })}
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.phone}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="password"
                  placeholder="Portal Password"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.password}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, password: e.target.value })}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs transition shadow-md shadow-blue-500/20"
                >
                  {loading ? "Adding..." : "Add Delivery Partner"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. RETURN INSPECT / ACTION MODAL */}
      <AnimatePresence>
        {selectedReturnDetail && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 my-8 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40">
                      <RotateCcw size={18} />
                    </div>
                    <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                      Return #{selectedReturnDetail._id.slice(-8).toUpperCase()}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Order Ref: #{selectedReturnDetail.orderNumber} • Submitted on{" "}
                    {new Date(selectedReturnDetail.createdAt).toLocaleString("en-US")}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedReturnDetail(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Status Banner */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">Current Status</span>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white capitalize">
                    {selectedReturnDetail.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 font-bold uppercase text-[10px] block">Refund Payable</span>
                  <span className="text-base font-black font-sora text-emerald-600">
                    ${selectedReturnDetail.totalRefundAmount}
                  </span>
                </div>
              </div>

              {/* Customer & Vendor Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px] block">Customer Details</span>
                  <p className="font-bold text-slate-900 dark:text-white">{selectedReturnDetail.customer?.name}</p>
                  <p className="text-slate-500 font-mono">{selectedReturnDetail.customer?.phone}</p>
                  <p className="text-slate-500">{selectedReturnDetail.customer?.address}</p>
                </div>

                <div className="p-4 bg-slate-50/70 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
                  <span className="font-bold text-slate-400 uppercase text-[10px] block">Vendor Details</span>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {selectedReturnDetail.vendorId?.shopName || selectedReturnDetail.vendorId?.name || "Vendor"}
                  </p>
                  <p className="text-slate-500">{selectedReturnDetail.vendorId?.email}</p>
                  <p className="text-slate-500 font-mono">{selectedReturnDetail.vendorId?.mobile}</p>
                </div>
              </div>

              {/* Items & Evidence Photos */}
              <div className="space-y-3 text-xs">
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Returned Items & Reason</span>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden p-3 bg-white dark:bg-slate-900 space-y-2">
                  {selectedReturnDetail.items?.map((item: any, idx: number) => (
                    <div key={idx} className="pt-2 first:pt-0 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">
                          {item.name} (Qty: {item.quantity})
                        </span>
                        <span className="font-black text-blue-600 font-sora">${item.refundAmount}</span>
                      </div>
                      <p className="text-amber-700 dark:text-amber-300 font-semibold text-[11px]">
                        Reason: {item.reason.replace(/_/g, " ")}
                      </p>
                      {item.description && (
                        <p className="text-slate-500 italic bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                          "{item.description}"
                        </p>
                      )}

                      {/* Photo evidence */}
                      {item.images && item.images.length > 0 && (
                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {item.images.map((img: string, i: number) => (
                            <a key={i} href={img} target="_blank" rel="noreferrer">
                              <img
                                src={img}
                                alt={`Evidence ${i + 1}`}
                                className="w-16 h-16 object-cover rounded-xl border border-slate-200 dark:border-slate-700 hover:opacity-90 shadow-xs"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Timeline */}
              {selectedReturnDetail.timeline && selectedReturnDetail.timeline.length > 0 && (
                <div className="space-y-2 text-xs">
                  <span className="font-bold text-slate-400 uppercase text-[10px] block">Audit Trail & Timeline</span>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                    {selectedReturnDetail.timeline.map((event: any, eIdx: number) => (
                      <div key={eIdx} className="flex items-start justify-between text-[11px]">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-white block">{event.message}</span>
                          <span className="text-slate-400 capitalize text-[10px]">Actor: {event.actorRole || "System"}</span>
                        </div>
                        <span className="text-slate-400 font-mono text-[10px]">
                          {new Date(event.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Controls based on Status */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                {/* 1. If RETURN_REQUESTED: Show Approve / Reject */}
                {selectedReturnDetail.status === "RETURN_REQUESTED" && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleApproveReturn(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 size={16} /> Approve Return Request
                      </button>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Rejection reason if declining..."
                        value={rejectionReasonInput}
                        onChange={(e) => setRejectionReasonInput(e.target.value)}
                        className="flex-1 px-3.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl outline-none bg-slate-50 dark:bg-slate-800"
                      />
                      <button
                        onClick={() => handleRejectReturn(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. If RETURN_APPROVED: Show Assign Delivery Partner */}
                {selectedReturnDetail.status === "RETURN_APPROVED" && (
                  <div className="p-4 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-2xl space-y-3">
                    <span className="font-bold text-blue-900 dark:text-blue-300 text-xs flex items-center gap-1.5">
                      <Truck size={15} /> Assign Pickup to Delivery Partner
                    </span>
                    <div className="flex items-center gap-3">
                      <select
                        value={selectedDeliveryPartnerForPickup}
                        onChange={(e) => setSelectedDeliveryPartnerForPickup(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs border border-blue-200 dark:border-blue-800 rounded-xl font-bold bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                      >
                        <option value="">-- Choose Delivery Partner --</option>
                        {deliveryPartners
                          .filter((dp) => dp.status === "active")
                          .map((dp) => (
                            <option key={dp._id} value={dp._id}>
                              {dp.name} ({dp.phone || dp.email})
                            </option>
                          ))}
                      </select>

                      <button
                        onClick={() => handleAssignPickup(selectedReturnDetail._id)}
                        disabled={processingReturnAction}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition"
                      >
                        Assign Pickup
                      </button>
                    </div>
                  </div>
                )}

                {/* 3. If RETURN_RECEIVED or REFUND_FAILED or Direct Refund: Show Process Razorpay Refund */}
                {["RETURN_RECEIVED", "REFUND_FAILED", "RETURN_APPROVED"].includes(selectedReturnDetail.status) && (
                  <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between gap-4">
                    <div>
                      <span className="font-bold text-emerald-900 dark:text-emerald-300 text-xs block">
                        Ready for Refund & Ledger Settlement
                      </span>
                      <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                        Will credit customer source account (${selectedReturnDetail.totalRefundAmount}) and record vendor ledger debit.
                      </span>
                    </div>

                    <button
                      onClick={() => handleProcessReturnRefund(selectedReturnDetail._id)}
                      disabled={processingReturnAction}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition shadow-sm flex items-center gap-1.5 shrink-0"
                    >
                      <DollarSign size={15} /> Process Razorpay Refund
                    </button>
                  </div>
                )}

                {/* 4. If REFUNDED: Summary badge */}
                {selectedReturnDetail.status === "REFUNDED" && (
                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 size={16} className="text-emerald-600" />
                      Refund of ${selectedReturnDetail.totalRefundAmount} completed successfully.
                    </span>
                    {selectedReturnDetail.refund?.razorpayRefundId && (
                      <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                        Refund ID: {selectedReturnDetail.refund.razorpayRefundId}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6.5. TRANSACTION DETAILS BREAKDOWN MODAL */}
      <AnimatePresence>
        {selectedTransactionDetail && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center font-bold text-sm">
                    <DollarSign size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                      Transaction Receipt Breakdown
                    </h3>
                    <p className="text-[11px] font-mono text-slate-400">
                      #{selectedTransactionDetail._id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTransactionDetail(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 font-sans text-xs">
                {/* Financial Summary Card */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 space-y-2">
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                    <span>Gross Customer Payment:</span>
                    <span className="font-black font-sora text-sm text-slate-900 dark:text-white">
                      ${(selectedTransactionDetail.grossAmount || selectedTransactionDetail.amount || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-rose-500">
                    <span>Platform Commission (Retained):</span>
                    <span className="font-bold">
                      -${(selectedTransactionDetail.platformCommission || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400 pt-2 border-t border-slate-200 dark:border-slate-700">
                    <span className="font-bold">Net Provider Payable:</span>
                    <span className="font-black font-sora text-base">
                      ${(selectedTransactionDetail.providerAmount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Metadata & Gateway Details */}
                <div className="grid grid-cols-2 gap-3 text-[11px]">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Module Type</span>
                    <span className="font-bold uppercase text-blue-600">
                      {selectedTransactionDetail.module || "Pet Shop Order"}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Payment Status</span>
                    <span className="font-bold uppercase text-emerald-600">
                      {selectedTransactionDetail.status || "PAID"}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Razorpay Order ID</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200 truncate block">
                      {selectedTransactionDetail.razorpayOrderId || "—"}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-400 block mb-0.5">Payment Method</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {selectedTransactionDetail.paymentMethod || "Online / UPI"}
                    </span>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800 text-[11px] space-y-1">
                  <span className="text-slate-400 font-bold block uppercase tracking-wider text-[10px]">
                    Customer & Payer Information
                  </span>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {selectedTransactionDetail.userId?.firstName
                      ? `${selectedTransactionDetail.userId.firstName} ${selectedTransactionDetail.userId.lastName || ""}`
                      : selectedTransactionDetail.customer?.name || "Customer"}
                  </p>
                  <p className="text-slate-500">
                    {selectedTransactionDetail.userId?.email || selectedTransactionDetail.customer?.email || "—"} • {selectedTransactionDetail.userId?.phone || selectedTransactionDetail.customer?.phone || "—"}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                >
                  Print Receipt
                </button>
                <button
                  onClick={() => setSelectedTransactionDetail(null)}
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold rounded-xl text-xs transition"
                >
                  Close Breakdown
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. EDIT COMMISSION MODAL */}
      <AnimatePresence>
        {editingCommission && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                  Edit Commission Rule: {editingCommission.module}
                </h3>
                <button
                  onClick={() => setEditingCommission(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSaveCommissionConfig} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Commission Percentage (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    value={editingCommission.commissionPercentage}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, commissionPercentage: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Fixed Base Fee ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingCommission.fixedFee || 0}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, fixedFee: e.target.value })
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={editingCommission.isActive}
                    onChange={(e) =>
                      setEditingCommission({ ...editingCommission, isActive: e.target.checked })
                    }
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="isActive" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Rule is Active
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition mt-4 shadow-md shadow-blue-500/20"
                >
                  Save Commission Rule
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
