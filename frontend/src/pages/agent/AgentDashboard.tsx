import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Store,
  Plus,
  FileText,
  Eye,
  Briefcase,
  AlertCircle,
  FileCode,
  X,
  Stethoscope,
  Phone,
  Mail,
  ShieldCheck,
  Truck,
  Trash2,
  Power,
  ChevronRight,
  Search,
  RefreshCw,
  Sparkles,
  Users,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

interface Vet {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  experience: number;
  idProof?: string;
  license?: string;
  photo?: string;
  status: string;
  createdAt: string;
}

interface Vendor {
  _id: string;
  name: string;
  shopName: string;
  email: string;
  mobile: string;
  shopSince: string;
  idProof?: string;
  license?: string;
  photo?: string;
  shopDocs?: string;
  status: string;
}

const AgentDashboard: React.FC = () => {
  const { toast } = useToast();
  const [agent, setAgent] = useState<any>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vets, setVets] = useState<Vet[]>([]);
  const [deliveryPartners, setDeliveryPartners] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "vendors" | "vets" | "delivery">("overview");

  const [tableSearch, setTableSearch] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);

  // Modal visibility
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddVet, setShowAddVet] = useState(false);
  const [showAddDelivery, setShowAddDelivery] = useState(false);
  const [showDocModal, setShowDocModal] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // Vendor Form Fields
  const [vendorForm, setVendorForm] = useState({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
  const [vendorPhotos, setVendorPhotos] = useState<{ idProof?: File; license?: File; photo?: File; shopDocs?: File }>({});

  // Vet Form Fields
  const [vetForm, setVetForm] = useState({ name: "", email: "", mobile: "", experience: "" });
  const [vetPhotos, setVetPhotos] = useState<{ idProof?: File; license?: File; photo?: File }>({});

  // Delivery Form Fields
  const [deliveryForm, setDeliveryForm] = useState({ name: "", email: "", phone: "", password: "" });

  useEffect(() => {
    try {
      const stored = localStorage.getItem("agent");
      if (stored) {
        setAgent(JSON.parse(stored));
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadAgentData = async () => {
    if (!agent?._id) return;
    try {
      setRefreshing(true);
      const [vendorsRes, vetsRes, dpRes] = await Promise.all([
        axios.get(`/agents/${agent._id}/vendors`).catch(() => ({ data: [] })),
        axios.get(`/agents/${agent._id}/vets`).catch(() => ({ data: [] })),
        axios.get("/delivery-partners").catch(() => ({ data: [] })),
      ]);

      if (Array.isArray(vendorsRes.data)) setVendors(vendorsRes.data);
      if (Array.isArray(vetsRes.data)) setVets(vetsRes.data);
      if (Array.isArray(dpRes.data)) setDeliveryPartners(dpRes.data);
    } catch (err) {
      console.error("Failed to load agent operations data", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (agent) {
      loadAgentData();
    }
  }, [agent]);

  // Submit new Vendor shop
  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vendorForm.name);
    data.append("shopName", vendorForm.shopName);
    data.append("email", vendorForm.email);
    data.append("mobile", vendorForm.mobile);
    data.append("shopSince", vendorForm.shopSince);
    data.append("submitBy", "agent");
    data.append("agentId", agent._id);

    if (vendorPhotos.idProof) data.append("idProof", vendorPhotos.idProof);
    if (vendorPhotos.license) data.append("license", vendorPhotos.license);
    if (vendorPhotos.photo) data.append("photo", vendorPhotos.photo);
    if (vendorPhotos.shopDocs) data.append("shopDocs", vendorPhotos.shopDocs);

    try {
      await axios.post("/vendors", data);
      toast({ title: "Vendor shop registered successfully!" });
      setShowAddVendor(false);
      setVendorForm({ name: "", shopName: "", email: "", mobile: "", shopSince: "" });
      setVendorPhotos({});
      loadAgentData();
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.error || "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Submit new Vet doctor
  const handleAddVet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const data = new FormData();
    data.append("name", vetForm.name);
    data.append("email", vetForm.email);
    data.append("mobile", vetForm.mobile);
    data.append("experience", vetForm.experience);
    data.append("agentId", agent._id);
    data.append("status", "inactive");

    if (vetPhotos.idProof) data.append("idProof", vetPhotos.idProof);
    if (vetPhotos.license) data.append("license", vetPhotos.license);
    if (vetPhotos.photo) data.append("photo", vetPhotos.photo);

    try {
      await axios.post("/vets", data);
      toast({ title: "Veterinarian registered successfully!" });
      setShowAddVet(false);
      setVetForm({ name: "", email: "", mobile: "", experience: "" });
      setVetPhotos({});
      loadAgentData();
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.error || "Unknown error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Add Delivery Partner
  const handleAddDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post("/delivery-partners", deliveryForm);
      toast({ title: "Delivery Partner added successfully!" });
      setShowAddDelivery(false);
      setDeliveryForm({ name: "", email: "", phone: "", password: "" });
      loadAgentData();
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
      toast({ title: `Status set to ${newStatus}!` });
      loadAgentData();
    } catch (err) {
      toast({ title: "Failed to update status", variant: "destructive" });
    }
  };

  const handleDeleteDelivery = async (id: string) => {
    if (!confirm("Delete this Delivery Partner?")) return;
    try {
      await axios.delete(`/delivery-partners/${id}`);
      toast({ title: "Delivery Partner deleted!" });
      loadAgentData();
    } catch (err) {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const pendingCount =
    vendors.filter((v) => v.status === "inactive").length +
    vets.filter((v) => v.status === "inactive").length;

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
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-500/20">
      <Helmet>
        <title>Field Ops | ILovePets Agent Portal</title>
      </Helmet>

      {/* ========================================================= */}
      {/* SIDEBAR NAVIGATION */}
      {/* ========================================================= */}
      <aside className="w-72 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0 sticky top-0 h-screen z-30 transition-all">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 p-0.5 shadow-lg shadow-blue-500/20 flex items-center justify-center">
                <Briefcase size={22} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight font-sora text-slate-900 dark:text-white">
                    {agent?.name || "Field Agent"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/60">
                    Field Operations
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
                Onboarding Ready
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Node :3001</span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Partner Operations
            </p>

            <button
              onClick={() => {
                setActiveTab("overview");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Briefcase size={18} />
                <span>Overview</span>
              </div>
              {activeTab === "overview" && <ChevronRight size={14} className="opacity-80" />}
            </button>

            <button
              onClick={() => {
                setActiveTab("vendors");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "vendors"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Store size={18} />
                <span>Merchant Shops</span>
              </div>
              <span className="text-[11px] opacity-70 font-mono">{vendors.length}</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("vets");
                setTableSearch("");
              }}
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
              onClick={() => {
                setActiveTab("delivery");
                setTableSearch("");
              }}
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
        </div>

        {/* Footer Profile & Exit */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              {agent?.name ? agent.name.slice(0, 2).toUpperCase() : "AG"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">
                {agent?.name || "Field Agent"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{agent?.email || "Agent Ops"}</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("agent");
              window.location.href = "/login";
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl transition text-xs font-bold border border-rose-200/60 dark:border-rose-900/30"
          >
            <Power size={14} /> Exit Agent Panel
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
                {activeTab === "overview" ? "Field Operations Desk" : `${activeTab} Management`}
              </h1>
              <Badge variant="outline" className="text-[10px] font-bold text-blue-600 border-blue-200">
                FIELD OPS
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Onboard regional stores, register verified doctors, and manage delivery fleet partners.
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
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition"
                />
              </div>
            )}

            <button
              onClick={loadAgentData}
              disabled={refreshing}
              className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition border border-slate-200/80 dark:border-slate-700 flex items-center justify-center"
              title="Refresh Data"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin text-blue-600" : ""} />
            </button>

            {activeTab === "vendors" && (
              <button
                onClick={() => setShowAddVendor(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
              >
                <Plus size={16} /> Register Shop
              </button>
            )}

            {activeTab === "vets" && (
              <button
                onClick={() => setShowAddVet(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
              >
                <Plus size={16} /> Register Vet
              </button>
            )}

            {activeTab === "delivery" && (
              <button
                onClick={() => setShowAddDelivery(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
              >
                <Plus size={16} /> Add Rider
              </button>
            )}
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
                <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 text-white shadow-xl shadow-blue-500/10">
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-100">
                        Shops Onboarded
                      </span>
                      <div className="p-2 bg-white/15 backdrop-blur-md rounded-xl">
                        <Store size={18} />
                      </div>
                    </div>
                    <p className="text-3xl font-black font-sora tracking-tight">
                      {vendors.length}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-blue-100 font-medium">
                      <CheckCircle2 size={14} className="text-emerald-300" />
                      <span>{vendors.filter((v) => v.status === "active").length} active merchant partners</span>
                    </div>
                  </div>
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Doctors Registered
                    </span>
                    <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 rounded-xl">
                      <Stethoscope size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {vets.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Verified veterinary doctors</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Delivery Fleet
                    </span>
                    <div className="p-2.5 bg-teal-50 dark:bg-teal-950/40 text-teal-600 rounded-xl">
                      <Truck size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {deliveryPartners.length}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Active fulfillment riders</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Verification Queue
                    </span>
                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-xl">
                      <AlertCircle size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-amber-600 dark:text-amber-400">
                    {pendingCount}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Awaiting admin KYC verification</p>
                </div>
              </div>

              {/* Quick Partner Registration Panels */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 text-amber-600 rounded-2xl w-fit">
                    <Store size={22} />
                  </div>
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Register Pet Store
                  </h3>
                  <p className="text-xs text-slate-500">
                    Add new pet food, accessories, or grooming storefronts to the ecosystem.
                  </p>
                  <button
                    onClick={() => setShowAddVendor(true)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    + Register Store
                  </button>
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="p-3 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 rounded-2xl w-fit">
                    <Stethoscope size={22} />
                  </div>
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Register Veterinarian
                  </h3>
                  <p className="text-xs text-slate-500">
                    Submit verified doctor profiles with council registration licenses.
                  </p>
                  <button
                    onClick={() => setShowAddVet(true)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    + Register Doctor
                  </button>
                </div>

                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="p-3 bg-teal-50 dark:bg-teal-950/40 text-teal-600 rounded-2xl w-fit">
                    <Truck size={22} />
                  </div>
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Add Delivery Rider
                  </h3>
                  <p className="text-xs text-slate-500">
                    Expand logistics fleet capacity for fast local door-to-door delivery.
                  </p>
                  <button
                    onClick={() => setShowAddDelivery(true)}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition"
                  >
                    + Add Rider
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 2. VENDORS TAB */}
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
                      <th className="p-4">Contact Info</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Verification Documents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(vendors, ["name", "shopName", "email", "mobile", "status"]).map((v) => (
                      <tr
                        key={v._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6">
                          <p className="font-bold text-slate-900 dark:text-white text-sm">
                            {v.shopName || "Store Vendor"}
                          </p>
                          <p className="text-[11px] text-slate-400">Representative: {v.name}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-slate-800 dark:text-slate-200">{v.email}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{v.mobile}</p>
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full border ${
                              v.status === "active"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40"
                                : "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40"
                            }`}
                          >
                            {v.status === "active" ? "Approved & Live" : "Pending Approval"}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} ID Proof`, path: v.idProof })}
                                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                                title="ID Proof"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} Trade License`, path: v.license })}
                                className="p-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                                title="License"
                              >
                                <FileCode size={14} />
                              </button>
                            )}
                            {v.shopDocs && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.shopName} Shop Docs`, path: v.shopDocs })}
                                className="p-2 text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                                title="Shop Docs"
                              >
                                <Eye size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {vendors.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-12 text-center text-slate-400">
                          No merchant shops onboarded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 3. VETS TAB */}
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
                      <th className="p-4 pl-6">Doctor Details</th>
                      <th className="p-4">Experience</th>
                      <th className="p-4">Contact Details</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Verification Documents</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(vets, ["name", "email", "mobile", "status"]).map((v) => (
                      <tr
                        key={v._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6 flex items-center gap-3">
                          <img
                            src={v.photo || "https://via.placeholder.com/80"}
                            alt={v.name}
                            className="w-10 h-10 object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
                          />
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white text-sm">{v.name}</p>
                            <p className="text-[10px] text-slate-400">
                              Added {v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "—"}
                            </p>
                          </div>
                        </td>
                        <td className="p-4 font-bold text-blue-600 dark:text-blue-400">
                          {v.experience} Years Exp
                        </td>
                        <td className="p-4">
                          <p className="text-slate-800 dark:text-slate-200">{v.email}</p>
                          <p className="text-[11px] text-slate-400 font-mono">{v.mobile}</p>
                        </td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full border ${
                              v.status === "active"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40"
                                : "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40"
                            }`}
                          >
                            {v.status === "active" ? "Verified & Live" : "Pending Verification"}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {v.idProof && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} ID Proof`, path: v.idProof })}
                                className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                                title="ID Proof"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            {v.license && (
                              <button
                                onClick={() => setShowDocModal({ title: `${v.name} Medical License`, path: v.license })}
                                className="p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl border border-slate-200 dark:border-slate-700 transition"
                                title="Medical License"
                              >
                                <FileCode size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {vets.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          No veterinary doctors registered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 4. DELIVERY TAB */}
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
                      <th className="p-4 pl-6">Rider Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Phone</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                    {filterList(deliveryPartners, ["name", "email", "phone", "status"]).map((dp: any) => (
                      <tr
                        key={dp._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-4 pl-6 font-bold text-slate-900 dark:text-white text-sm">
                          {dp.name}
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300">{dp.email}</td>
                        <td className="p-4 text-slate-400 font-mono">{dp.phone || "—"}</td>
                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                              dp.status === "active"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-950/40"
                            }`}
                          >
                            {dp.status}
                          </span>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleDeliveryStatus(dp)}
                              className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition"
                              title="Toggle Active Status"
                            >
                              <Power size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteDelivery(dp._id)}
                              className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                              title="Delete Rider"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {deliveryPartners.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-12 text-center text-slate-400">
                          No delivery partners registered in your fleet.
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

      {/* ========================================================= */}
      {/* MODALS */}
      {/* ========================================================= */}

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
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                  {showDocModal.title}
                </h3>
                <button
                  onClick={() => setShowDocModal(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 flex justify-center bg-slate-50 dark:bg-slate-800/40">
                <img
                  src={showDocModal.path}
                  alt={showDocModal.title}
                  className="max-h-[500px] object-contain rounded-2xl border border-slate-200 dark:border-slate-700"
                  onError={(e: any) => {
                    e.target.onerror = null;
                    e.target.src = "https://via.placeholder.com/500x300?text=Document+Format+Not+Supported";
                  }}
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. ADD VENDOR MODAL */}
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
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                  Register Shop Vendor
                </h3>
                <button
                  onClick={() => setShowAddVendor(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleAddVendor} className="p-6 space-y-3.5 max-h-[70vh] overflow-y-auto">
                <input
                  placeholder="Representative Full Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.name}
                  onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                />
                <input
                  placeholder="Shop / Store Name"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.shopName}
                  onChange={(e) => setVendorForm({ ...vendorForm, shopName: e.target.value })}
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.email}
                  onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                />
                <input
                  placeholder="Mobile Number (10 digits)"
                  required
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vendorForm.mobile}
                  onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="date"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-900 dark:text-white"
                  value={vendorForm.shopSince}
                  onChange={(e) => setVendorForm({ ...vendorForm, shopSince: e.target.value })}
                />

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
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Business License</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setVendorPhotos({ ...vendorPhotos, license: e.target.files?.[0] })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Representative Photo</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setVendorPhotos({ ...vendorPhotos, photo: e.target.files?.[0] })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-3 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition"
                >
                  {loading ? "Submitting Registration..." : "Submit Store Registration"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. ADD VET MODAL */}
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
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                  Register Veterinarian Doctor
                </h3>
                <button
                  onClick={() => setShowAddVet(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleAddVet} className="p-6 space-y-3.5 max-h-[70vh] overflow-y-auto">
                <input
                  placeholder="Doctor Full Name"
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
                  placeholder="Mobile Number (10 digits)"
                  required
                  maxLength={10}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.mobile}
                  onChange={(e) => setVetForm({ ...vetForm, mobile: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="number"
                  placeholder="Years of Experience"
                  required
                  min={0}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={vetForm.experience}
                  onChange={(e) => setVetForm({ ...vetForm, experience: e.target.value })}
                />

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">ID Proof (Passport / Aadhaar)</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setVetPhotos({ ...vetPhotos, idProof: e.target.files?.[0] })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Medical Council License</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setVetPhotos({ ...vetPhotos, license: e.target.files?.[0] })}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Doctor Photo</label>
                  <input
                    type="file"
                    required
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setVetPhotos({ ...vetPhotos, photo: e.target.files?.[0] })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-3 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition"
                >
                  {loading ? "Submitting Registration..." : "Submit Doctor Registration"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 4. ADD DELIVERY PARTNER MODAL */}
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
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                  Add Delivery Partner
                </h3>
                <button
                  onClick={() => setShowAddDelivery(false)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleAddDelivery} className="p-6 space-y-3.5">
                <input
                  placeholder="Rider Full Name"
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
                  placeholder="Phone Number (10 digits)"
                  maxLength={10}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.phone}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, phone: e.target.value.replace(/\D/g, "") })}
                />
                <input
                  type="password"
                  placeholder="Password"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  value={deliveryForm.password}
                  onChange={(e) => setDeliveryForm({ ...deliveryForm, password: e.target.value })}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-3 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition"
                >
                  {loading ? "Adding Rider..." : "Register Delivery Rider"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AgentDashboard;
