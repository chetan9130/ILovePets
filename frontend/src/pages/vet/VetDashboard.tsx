import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";
import {
  Stethoscope,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  Activity,
  Video,
  CreditCard,
  Loader2,
  Power,
  ChevronRight,
  ShieldCheck,
  Search,
  RefreshCw,
  Plus,
  X,
  IndianRupee,
  FileText,
  Settings,
  Printer,
  Lock,
  Unlock,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";

const timeSlots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

const VetDashboard: React.FC = () => {
  const { toast } = useToast();
  const [vet, setVet] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "appointments" | "slots" | "financials" | "profile">("overview");

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [tableSearch, setTableSearch] = useState<string>("");
  const [appointmentFilter, setAppointmentFilter] = useState<"all" | "scheduled" | "in-progress" | "completed" | "cancelled">("all");
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState({
    totalAppointments: 0,
    scheduled: 0,
    completed: 0,
    todayAppointments: 0,
    totalRevenue: 0,
  });

  const [ledgerSummary, setLedgerSummary] = useState({
    availableBalance: 0,
    pendingHold: 0,
    totalSettled: 0,
    totalEarned: 0,
  });
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);

  // Slots state
  const [createdSlots, setCreatedSlots] = useState<Record<string, boolean> | null>(null);
  const [savingSlots, setSavingSlots] = useState(false);

  // Reschedule modal state
  const [rescheduleAppt, setRescheduleAppt] = useState<any>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<Record<string, boolean>>({});
  const [hasRescheduleSlots, setHasRescheduleSlots] = useState(false);

  // Prescription modal state
  const [prescriptionAppt, setPrescriptionAppt] = useState<any>(null);
  const [prescriptionText, setPrescriptionText] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [viewPrescriptionAppt, setViewPrescriptionAppt] = useState<any>(null);

  // Fee & Profile state
  const [consultationFee, setConsultationFee] = useState<number | string>(500);
  const [updatingFee, setUpdatingFee] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    mobile: "",
    experience: 0,
  });
  const [profilePhoto, setProfilePhoto] = useState<File | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const isRescheduleSlotPassed = (slotTime: string) => {
    if (!rescheduleDate) return false;
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const formattedToday = `${year}-${month}-${day}`;

    if (rescheduleDate === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  useEffect(() => {
    if (!vet?._id || !rescheduleDate) {
      setRescheduleSlots({});
      setHasRescheduleSlots(false);
      return;
    }
    axios
      .get(`/vets/${vet._id}/slots/${rescheduleDate}`)
      .then((res) => {
        setRescheduleSlots(res.data.slots || {});
        setHasRescheduleSlots(true);
      })
      .catch(() => {
        setRescheduleSlots({});
        setHasRescheduleSlots(false);
      });
  }, [rescheduleDate, vet]);

  const handleReschedule = async (time: string) => {
    if (!rescheduleAppt || !rescheduleDate) return;
    if (isRescheduleSlotPassed(time)) {
      toast({ title: "Selected time slot has already passed", variant: "destructive" });
      return;
    }
    try {
      await axios.post(`/appointments/${rescheduleAppt._id}/reschedule`, {
        newDate: rescheduleDate,
        newTime: time,
      });
      toast({ title: "✅ Consultation Rescheduled Successfully!" });
      setRescheduleAppt(null);
      setRescheduleDate("");
      loadVetData();
    } catch (err) {
      toast({ title: "Failed to reschedule appointment", variant: "destructive" });
    }
  };

  const handleStartCall = async (appt: any) => {
    try {
      if (appt.status === "scheduled") {
        await axios.put(`/appointments/${appt._id}`, { status: "in-progress" });
        toast({ title: "Room initiated! Client can join now." });
      }
      window.location.href = `/video-consultation/${appt._id}?role=vet`;
    } catch (err) {
      toast({ title: "Failed to initiate call", variant: "destructive" });
    }
  };

  const fetchSlots = async () => {
    if (!vet?._id || !date) {
      setCreatedSlots(null);
      return;
    }
    try {
      const res = await axios.get(`/vets/${vet._id}/slots/${date}`);
      setCreatedSlots(res.data.slots || {});
    } catch (err) {
      setCreatedSlots(null);
    }
  };

  useEffect(() => {
    fetchSlots();
  }, [vet, date]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("vet");
      if (stored) {
        const parsed = JSON.parse(stored);
        setVet(parsed);
        setProfileForm({
          name: parsed.name || "",
          email: parsed.email || "",
          mobile: parsed.mobile || "",
          experience: parsed.experience || 0,
        });
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error(e);
      window.location.href = "/login";
    }
  }, []);

  const loadVetData = async () => {
    if (!vet?._id) return;
    try {
      setRefreshing(true);
      const [statsRes, appointmentsRes] = await Promise.all([
        axios.get(`/stats/vet/${vet._id}`).catch(() => ({ data: null })),
        axios.get(`/appointments/vet/${vet._id}`).catch(() => ({ data: [] })),
      ]);

      if (statsRes?.data && typeof statsRes.data.totalAppointments === "number") {
        setStats((prev) => ({ ...prev, ...statsRes.data }));
      }
      if (Array.isArray(appointmentsRes?.data)) {
        setAppointments(appointmentsRes.data);
      }

      // Load Financial Ledger & Balance
      const balanceRes = await axios.get(`/payments/balance/vet/${vet._id}`).catch(() => ({ data: null }));
      if (balanceRes?.data?.balance) {
        setLedgerSummary((prev) => ({ ...prev, ...balanceRes.data.balance }));
      }

      const ledgerRes = await axios.get(`/payments/ledger/vet/${vet._id}`).catch(() => ({ data: null }));
      if (Array.isArray(ledgerRes?.data?.entries)) {
        setLedgerEntries(ledgerRes.data.entries);
      }
    } catch (err) {
      console.error("Failed to load vet details", err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (vet) {
      loadVetData();
    }
  }, [vet]);

  useEffect(() => {
    if (!vet?._id) return;
    axios
      .get(`/vets/${vet._id}`)
      .then((res) => {
        if (res?.data) {
          const updatedVet = { ...vet, ...res.data };
          setVet(updatedVet);
          localStorage.setItem("vet", JSON.stringify(updatedVet));
          setConsultationFee(res.data.fee || 500);
          setProfileForm({
            name: res.data.name || "",
            email: res.data.email || "",
            mobile: res.data.mobile || "",
            experience: res.data.experience || 0,
          });
        }
      })
      .catch((err) => {
        console.error("Failed to load live vet profile:", err);
      });
  }, [vet?._id]);

  const handleUpdateFee = async () => {
    if (!vet?._id) return;
    const feeNum = Number(consultationFee);
    if (isNaN(feeNum) || feeNum <= 0) {
      toast({ title: "Please enter a valid fee amount", variant: "destructive" });
      return;
    }

    try {
      setUpdatingFee(true);
      const res = await axios.put(`/vets/${vet._id}`, { fee: feeNum });
      const updatedVet = { ...vet, fee: res.data.fee };
      setVet(updatedVet);
      localStorage.setItem("vet", JSON.stringify(updatedVet));
      toast({ title: `✅ Consultation fee updated to ₹${res.data.fee}!` });
    } catch (err) {
      console.error("Failed to update consultation fee:", err);
      toast({ title: "Failed to update consultation fee", variant: "destructive" });
    } finally {
      setUpdatingFee(false);
    }
  };

  // Create standard slots
  const createSlots = async () => {
    if (!date) {
      toast({ title: "Please choose a date", variant: "destructive" });
      return;
    }

    const slotsObj: any = {};
    timeSlots.forEach((t) => (slotsObj[t] = false));

    try {
      setSavingSlots(true);
      await axios.post(`/vets/${vet._id}/slots`, {
        date,
        slots: slotsObj,
      });

      toast({ title: `✅ Standard consultation slots published for ${date}!` });
      fetchSlots();
    } catch (err) {
      toast({ title: "Failed to create slots", variant: "destructive" });
    } finally {
      setSavingSlots(false);
    }
  };

  // Toggle individual slot availability
  const handleToggleSingleSlot = async (slotTime: string) => {
    if (!date || !vet?._id) return;
    const currentStatus = createdSlots ? createdSlots[slotTime] : false;
    const newStatus = !currentStatus;

    const newSlots = { ...(createdSlots || {}) };
    timeSlots.forEach((t) => {
      if (newSlots[t] === undefined) newSlots[t] = false;
    });
    newSlots[slotTime] = newStatus;

    try {
      await axios.post(`/vets/${vet._id}/slots`, {
        date,
        slots: newSlots,
      });
      setCreatedSlots(newSlots);
      toast({
        title: newStatus ? `Slot ${slotTime} blocked` : `Slot ${slotTime} opened for patients`,
      });
    } catch (err) {
      toast({ title: "Failed to update slot status", variant: "destructive" });
    }
  };

  const handleUpdateStatus = async (appointmentId: string, status: string) => {
    try {
      await axios.put(`/appointments/${appointmentId}`, { status });
      toast({ title: `Appointment status set to ${status}!` });
      loadVetData();
    } catch (err) {
      toast({ title: "Failed to update appointment", variant: "destructive" });
    }
  };

  // Save Prescription & Clinical Notes
  const handleSavePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prescriptionAppt?._id) return;

    try {
      setSavingPrescription(true);
      await axios.put(`/appointments/${prescriptionAppt._id}`, {
        prescription: prescriptionText,
        notes: clinicalNotes,
        status: "completed",
      });

      toast({
        title: "🩺 Prescription Issued Successfully!",
        description: "Patient has been notified with prescription details.",
      });

      setPrescriptionAppt(null);
      setPrescriptionText("");
      setClinicalNotes("");
      loadVetData();
    } catch (err) {
      toast({ title: "Failed to issue prescription", variant: "destructive" });
    } finally {
      setSavingPrescription(false);
    }
  };

  // Save Doctor Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vet?._id) return;

    try {
      setSavingProfile(true);
      const data = new FormData();
      data.append("name", profileForm.name);
      data.append("email", profileForm.email);
      data.append("mobile", profileForm.mobile);
      data.append("experience", String(profileForm.experience));
      data.append("fee", String(consultationFee));
      if (profilePhoto) {
        data.append("photo", profilePhoto);
      }

      const res = await axios.put(`/vets/${vet._id}`, data);
      const updated = { ...vet, ...res.data };
      setVet(updated);
      localStorage.setItem("vet", JSON.stringify(updated));

      toast({ title: "✅ Profile details updated successfully!" });
    } catch (err) {
      toast({ title: "Failed to update profile", variant: "destructive" });
    } finally {
      setSavingProfile(false);
    }
  };

  // Search and Tab Filtering
  const filteredAppointments = appointments
    .filter((a) => {
      if (appointmentFilter === "all") return true;
      return a.status === appointmentFilter;
    })
    .filter((a) => {
      if (!tableSearch) return true;
      const q = tableSearch.toLowerCase();
      return (
        (a.petName && a.petName.toLowerCase().includes(q)) ||
        (a.ownerName && a.ownerName.toLowerCase().includes(q)) ||
        (a.phone && a.phone.includes(q)) ||
        (a.reason && a.reason.toLowerCase().includes(q)) ||
        (a.status && a.status.toLowerCase().includes(q))
      );
    });

  const upcomingConsultationsCount = appointments.filter((a) => a.status === "scheduled" || a.status === "in-progress").length;

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-blue-500/20">
      <Helmet>
        <title>Doctor Portal | ILovePets Veterinarian</title>
      </Helmet>

      {/* ========================================================= */}
      {/* SIDEBAR NAVIGATION */}
      {/* ========================================================= */}
      <aside className="w-72 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0 sticky top-0 h-screen z-30 transition-all">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 p-0.5 shadow-lg shadow-blue-500/20 flex items-center justify-center">
                <Stethoscope size={22} className="text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base tracking-tight font-sora text-slate-900 dark:text-white">
                    {vet?.name ? `Dr. ${vet.name.replace(/^Dr\.?\s*/i, "")}` : "ILovePets Vet"}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider rounded-md bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400 border border-cyan-200/60 dark:border-cyan-800/60">
                    Medical Doctor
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
                Clinic Live
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Node :3001</span>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Practice Management
            </p>

            <button
              onClick={() => {
                setActiveTab("overview");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "overview"
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Activity size={18} />
                <span>Overview</span>
              </div>
              {activeTab === "overview" && <ChevronRight size={14} className="opacity-80" />}
            </button>

            <button
              onClick={() => {
                setActiveTab("appointments");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "appointments"
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Video size={18} />
                <span>Consultations</span>
              </div>
              {upcomingConsultationsCount > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] font-black rounded-full ${
                    activeTab === "appointments"
                      ? "bg-white text-blue-700"
                      : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  }`}
                >
                  {upcomingConsultationsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab("slots");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "slots"
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Clock size={18} />
                <span>Slot Availability</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>

            <button
              onClick={() => {
                setActiveTab("financials");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "financials"
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard size={18} />
                <span>Doctor Earnings</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>

            <button
              onClick={() => {
                setActiveTab("profile");
                setTableSearch("");
              }}
              className={`flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === "profile"
                  ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings size={18} />
                <span>Doctor Profile</span>
              </div>
              <ChevronRight size={14} className="opacity-40" />
            </button>
          </nav>
        </div>

        {/* Footer Profile & Exit */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-inner">
              {vet?.name ? vet.name.slice(0, 2).toUpperCase() : "DR"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate text-slate-800 dark:text-slate-200">
                {vet?.name || "Doctor"}
              </p>
              <p className="text-[10px] text-slate-400 truncate">{vet?.mobile || vet?.email}</p>
            </div>
          </div>

          <button
            onClick={() => {
              localStorage.removeItem("vet");
              window.location.href = "/login";
            }}
            className="flex items-center justify-center gap-2 w-full py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl transition text-xs font-bold border border-rose-200/60 dark:border-rose-900/30"
          >
            <Power size={14} /> Exit Vet Panel
          </button>
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================= */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto max-h-screen">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800 px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black font-sora tracking-tight text-slate-900 dark:text-white capitalize">
                {activeTab === "overview"
                  ? "Veterinary Practice Desk"
                  : activeTab === "profile"
                  ? "Doctor Profile Settings"
                  : `${activeTab} Management`}
              </h1>
              <Badge variant="outline" className="text-[10px] font-bold text-cyan-600 border-cyan-200">
                VERIFIED DOCTOR
              </Badge>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Conduct HD telemedicine checkups, manage consultation calendar, and track payout ledgers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === "appointments" && (
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  placeholder="Search patients or date..."
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium transition"
                />
              </div>
            )}

            <button
              onClick={loadVetData}
              disabled={refreshing}
              className="p-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition border border-slate-200/80 dark:border-slate-700 flex items-center justify-center"
              title="Refresh Practice Data"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin text-blue-600" : ""} />
            </button>

            <button
              onClick={() => setActiveTab("slots")}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
            >
              <Plus size={16} /> Open Slots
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
                <div className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-700 text-white shadow-xl shadow-blue-500/10">
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-100">
                        Total Practice Revenue
                      </span>
                      <div className="p-2 bg-white/15 backdrop-blur-md rounded-xl">
                        <IndianRupee size={18} />
                      </div>
                    </div>
                    <p className="text-3xl font-black font-sora tracking-tight">
                      ₹{(stats?.totalRevenue ?? 0).toLocaleString()}
                    </p>
                    <div className="flex items-center gap-1.5 text-[11px] text-cyan-100 font-medium">
                      <TrendingUp size={14} className="text-emerald-300" />
                      <span>{stats?.completed ?? 0} successfully fulfilled checkups</span>
                    </div>
                  </div>
                  <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Total Bookings
                    </span>
                    <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl">
                      <Activity size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats?.totalAppointments ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Lifetime consultations requested</p>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                      Upcoming Sessions
                    </span>
                    <div className="p-2.5 bg-purple-50 dark:bg-purple-950/40 text-purple-600 rounded-xl">
                      <Calendar size={18} />
                    </div>
                  </div>
                  <p className="text-3xl font-black font-sora mt-3 text-slate-900 dark:text-white">
                    {stats?.scheduled ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">{upcomingConsultationsCount} active in queue</p>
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
                    ₹{(ledgerSummary?.availableBalance ?? 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Disbursable payout credit</p>
                </div>
              </div>

              {/* Consultation Charges & Quick Slot Generator */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white flex items-center gap-2">
                      <CreditCard size={18} className="text-blue-600" /> Consultation Charges
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Set your per-session telemedicine fee shown to pet parents during booking.
                  </p>
                  <div className="space-y-3">
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                      <input
                        type="number"
                        placeholder="e.g. 500"
                        value={consultationFee}
                        onChange={(e) => setConsultationFee(e.target.value)}
                        className="w-full pl-8 pr-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                      />
                    </div>
                    <button
                      onClick={handleUpdateFee}
                      disabled={updatingFee}
                      className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
                    >
                      {updatingFee ? (
                        <>
                          <Loader2 className="animate-spin" size={14} /> Updating...
                        </>
                      ) : (
                        "Save Fee Changes"
                      )}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-2 rounded-3xl p-6 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Clock size={18} className="text-cyan-600" /> Fast Slot Availability Opener
                  </h3>
                  <p className="text-xs text-slate-500">
                    Choose a date to publish all 8 standard consultation slots (10:00 AM - 5:00 PM).
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="date"
                      min={new Date().toISOString().split("T")[0]}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-900 dark:text-white"
                    />
                    <button
                      onClick={createSlots}
                      disabled={savingSlots}
                      className="px-6 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center gap-1.5"
                    >
                      {savingSlots ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Open Slots
                    </button>
                  </div>

                  {createdSlots && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold text-slate-400">Live Status for {date}:</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {Object.keys(createdSlots).map((time) => (
                          <div
                            key={time}
                            className={`px-3 py-2 text-[11px] font-extrabold rounded-xl border text-center ${
                              createdSlots[time]
                                ? "bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/20 dark:border-rose-900/30"
                                : "bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-900/30"
                            }`}
                          >
                            {time} • {createdSlots[time] ? "Booked" : "Available"}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 2. APPOINTMENTS TAB */}
          {/* ========================================================= */}
          {activeTab === "appointments" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Filter Sub-nav */}
              <div className="flex flex-wrap items-center gap-2">
                {(["all", "scheduled", "in-progress", "completed", "cancelled"] as const).map((statusKey) => (
                  <button
                    key={statusKey}
                    onClick={() => setAppointmentFilter(statusKey)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition ${
                      appointmentFilter === statusKey
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    {statusKey.replace("-", " ")}
                  </button>
                ))}
              </div>

              {/* Consultations Table */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <th className="p-4 pl-6">Patient & Owner</th>
                        <th className="p-4">Date & Time</th>
                        <th className="p-4">Reason / Mode</th>
                        <th className="p-4">Payment</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
                      {filteredAppointments.map((a) => (
                        <tr
                          key={a._id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="p-4 pl-6">
                            <p className="font-bold text-slate-900 dark:text-white text-sm">{a.petName || "Pet Patient"}</p>
                            <p className="text-[11px] text-slate-400">
                              {a.ownerName || "Pet Parent"} • {a.phone || "—"}
                            </p>
                          </td>
                          <td className="p-4">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                              {a.date ? new Date(a.date).toLocaleDateString() : "—"}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Clock size={11} /> {a.time}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                              {a.reason || a.intakeForm?.reason || "General Consultation"}
                            </span>
                            <span className="text-[10px] text-blue-600 font-bold uppercase">{a.appointmentType || "Online HD"}</span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full border ${
                                a.paymentStatus === "paid"
                                  ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40"
                                  : a.paymentStatus === "free"
                                  ? "bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-950/40"
                                  : "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/40"
                              }`}
                            >
                              {a.paymentStatus === "paid" ? `Paid ₹${a.amount || 500}` : a.paymentStatus === "free" ? "Free" : "Pending"}
                            </span>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 text-[10px] font-extrabold rounded-full uppercase ${
                                a.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 border border-emerald-200"
                                  : a.status === "cancelled"
                                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 border border-rose-200"
                                  : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 border border-blue-200"
                              }`}
                            >
                              {a.status}
                            </span>
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {a.status === "scheduled" && (
                                <button
                                  onClick={() => handleStartCall(a)}
                                  className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-1.5 transition shadow-sm"
                                  title="Start Consultation Room"
                                >
                                  <Video size={13} /> Start Call
                                </button>
                              )}
                              {a.status === "in-progress" && (
                                <button
                                  onClick={() => handleStartCall(a)}
                                  className="px-3 py-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl flex items-center gap-1.5 transition dark:bg-emerald-950/40"
                                  title="Rejoin Active Session"
                                >
                                  <Video size={13} /> Rejoin
                                </button>
                              )}

                              {/* Prescribe / Notes Button */}
                              <button
                                onClick={() => {
                                  setPrescriptionAppt(a);
                                  setPrescriptionText(a.prescription || "");
                                  setClinicalNotes(a.notes || "");
                                }}
                                className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 rounded-xl transition"
                                title="Write Prescription & Medical Notes"
                              >
                                <FileText size={15} />
                              </button>

                              {a.prescription && (
                                <button
                                  onClick={() => setViewPrescriptionAppt(a)}
                                  className="p-2 bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950/40 rounded-xl transition"
                                  title="View Prescription Slip"
                                >
                                  <Printer size={15} />
                                </button>
                              )}

                              {a.status === "scheduled" && (
                                <button
                                  onClick={() => setRescheduleAppt(a)}
                                  className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/40 rounded-xl transition"
                                  title="Reschedule Session"
                                >
                                  <Clock size={15} />
                                </button>
                              )}
                              <button
                                onClick={() => handleUpdateStatus(a._id, "completed")}
                                className="p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 rounded-xl transition"
                                title="Mark as Completed"
                              >
                                <CheckCircle size={15} />
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(a._id, "cancelled")}
                                className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 rounded-xl transition"
                                title="Cancel Consultation"
                              >
                                <XCircle size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {filteredAppointments.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-12 text-center text-slate-400">
                            No consultations match your filter or search query.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 3. SLOTS TAB */}
          {/* ========================================================= */}
          {activeTab === "slots" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-3xl p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                    Consultation Calendar Slots
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click on any individual slot to toggle between Open / Blocked, or publish standard 8-hour windows.
                  </p>
                </div>

                <button
                  onClick={createSlots}
                  disabled={savingSlots}
                  className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-2xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {savingSlots ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />} Open All Standard Slots
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 max-w-xl">
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-900 dark:text-white"
                />
              </div>

              {createdSlots ? (
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                      Live Slots for {date}
                    </span>
                    <span className="text-[11px] text-slate-400">Click any card to toggle availability</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {timeSlots.map((time) => {
                      const isBookedOrBlocked = createdSlots[time] === true;
                      return (
                        <button
                          key={time}
                          onClick={() => handleToggleSingleSlot(time)}
                          className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition text-center hover:scale-[1.02] cursor-pointer ${
                            isBookedOrBlocked
                              ? "bg-rose-50/70 border-rose-200 text-rose-700 dark:bg-rose-950/20 dark:border-rose-900/30"
                              : "bg-emerald-50/70 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/30"
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            {isBookedOrBlocked ? <Lock size={14} /> : <Unlock size={14} />}
                            <span className="font-extrabold text-sm">{time}</span>
                          </div>
                          <span className="text-[10px] font-bold uppercase">
                            {isBookedOrBlocked ? "Blocked / Booked" : "Open for Booking"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-slate-400 text-xs font-medium space-y-2">
                  <p>No availability published yet for {date}.</p>
                  <button
                    onClick={createSlots}
                    className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl font-bold text-xs"
                  >
                    Click to Open 10 AM - 5 PM Slots
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* 4. FINANCIALS TAB */}
          {/* ========================================================= */}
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
                      ₹{(ledgerSummary?.availableBalance ?? 0).toLocaleString()}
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
                      ₹{(ledgerSummary?.pendingHold ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Settlement security window</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
                    <Clock size={22} />
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Settled</span>
                    <p className="text-2xl font-black font-sora text-blue-600 dark:text-blue-400 mt-1">
                      ₹{(ledgerSummary?.totalSettled ?? 0).toLocaleString()}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">Paid to doctor bank account</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600">
                    <ShieldCheck size={22} />
                  </div>
                </div>
              </div>

              {/* Ledger Table */}
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-extrabold font-sora text-base text-slate-900 dark:text-white">
                    Immutable Practice Ledger
                  </h3>
                  <p className="text-xs text-slate-500">Video consultation disbursements and retained earnings</p>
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
                            <p className="text-[10px] text-slate-400 font-mono">{entry.referenceId || "Telemedicine"}</p>
                          </td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">
                            ₹{entry.grossAmount?.toLocaleString() || 0}
                          </td>
                          <td className="p-4 text-rose-500 font-semibold">
                            -₹{entry.platformFee?.toLocaleString() || 0}
                          </td>
                          <td className="p-4 font-black font-sora text-sm text-emerald-600 dark:text-emerald-400">
                            ₹{entry.netAmount?.toLocaleString() || 0}
                          </td>
                          <td className="p-4 font-mono text-slate-600 dark:text-slate-300">
                            ₹{entry.balanceAfter?.toLocaleString() || 0}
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

          {/* ========================================================= */}
          {/* 5. DOCTOR PROFILE SETTINGS TAB */}
          {/* ========================================================= */}
          {activeTab === "profile" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-3xl p-8 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6 max-w-2xl"
            >
              <div>
                <h3 className="text-lg font-bold font-sora text-slate-900 dark:text-white">
                  Doctor Profile & Practice Details
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your contact details, clinical experience, and consultation charges.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Doctor Name</label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Mobile Phone</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={profileForm.mobile}
                      onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value.replace(/\D/g, "") })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Years of Experience</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={profileForm.experience}
                      onChange={(e) => setProfileForm({ ...profileForm, experience: Number(e.target.value) })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-1">Consultation Fee (₹)</label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Update Doctor Photo</label>
                  <input
                    type="file"
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700"
                    onChange={(e) => setProfilePhoto(e.target.files?.[0] || null)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full mt-4 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {savingProfile ? <Loader2 className="animate-spin" size={14} /> : "Save Profile Details"}
                </button>
              </form>
            </motion.div>
          )}
        </div>
      </main>

      {/* ========================================================= */}
      {/* 1. PRESCRIPTION WRITER MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {prescriptionAppt && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText size={18} className="text-blue-600" /> Issue Clinical Prescription
                </h3>
                <button
                  onClick={() => setPrescriptionAppt(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs space-y-0.5">
                <p className="font-bold text-slate-900 dark:text-white">
                  Patient: {prescriptionAppt.petName} ({prescriptionAppt.ownerName})
                </p>
                <p className="text-[11px] text-slate-400">
                  Phone: {prescriptionAppt.phone} • Date: {new Date(prescriptionAppt.date).toLocaleDateString()}
                </p>
              </div>

              <form onSubmit={handleSavePrescription} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Rx / Medications & Dosage Instructions
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="e.g. 1. Meloxicam 0.5mg - 1 tab daily after food (3 days)&#10;2. Amoxicillin 250mg - twice daily"
                    value={prescriptionText}
                    onChange={(e) => setPrescriptionText(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Clinical Observations & Diet / Follow-up Notes
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Keep hydrated. Follow up after 5 days if fever persists."
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPrescription}
                  className="w-full py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {savingPrescription ? <Loader2 className="animate-spin" size={14} /> : "Sign & Send Prescription"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* 2. PRESCRIPTION PREVIEW / SLIP MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {viewPrescriptionAppt && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white flex items-center gap-2">
                  <Printer size={18} className="text-teal-600" /> Prescription Slip
                </h3>
                <button
                  onClick={() => setViewPrescriptionAppt(null)}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3 font-mono text-xs">
                <div className="border-b pb-2 border-slate-200 dark:border-slate-700 flex justify-between">
                  <div>
                    <p className="font-bold text-sm text-slate-900 dark:text-white font-sora">
                      Dr. {vet?.name || "Veterinarian"}
                    </p>
                    <p className="text-[10px] text-slate-400">ILovePets Telehealth Clinic</p>
                  </div>
                  <span className="text-[10px] text-slate-400">{new Date(viewPrescriptionAppt.date).toLocaleDateString()}</span>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Patient</p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {viewPrescriptionAppt.petName} (Parent: {viewPrescriptionAppt.ownerName})
                  </p>
                </div>

                <div className="pt-2">
                  <p className="text-[10px] text-slate-400 uppercase font-bold text-blue-600">Rx / Prescribed Medication</p>
                  <p className="whitespace-pre-wrap mt-1 text-slate-800 dark:text-slate-200">
                    {viewPrescriptionAppt.prescription}
                  </p>
                </div>

                {viewPrescriptionAppt.notes && (
                  <div className="pt-2">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Clinical Notes</p>
                    <p className="whitespace-pre-wrap mt-1 text-slate-700 dark:text-slate-300">
                      {viewPrescriptionAppt.notes}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => window.print()}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold text-xs shadow-sm transition flex items-center justify-center gap-2"
              >
                <Printer size={14} /> Print / Save PDF
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* 3. RESCHEDULE MODAL */}
      {/* ========================================================= */}
      <AnimatePresence>
        {rescheduleAppt && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b pb-3 border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold font-sora text-slate-900 dark:text-white">
                  Reschedule Appointment
                </h3>
                <button
                  onClick={() => {
                    setRescheduleAppt(null);
                    setRescheduleDate("");
                  }}
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                    Patient Details
                  </span>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {rescheduleAppt.petName} ({rescheduleAppt.ownerName})
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Current: {new Date(rescheduleAppt.date).toLocaleDateString()} at {rescheduleAppt.time}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Select New Date
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500/20 outline-none text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Available Slots for Chosen Date
                  </label>
                  {!rescheduleDate ? (
                    <p className="text-xs text-slate-400 text-center py-4 border border-dashed rounded-2xl">
                      Please pick a date above
                    </p>
                  ) : hasRescheduleSlots ? (
                    <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                      {Object.keys(rescheduleSlots).map((time) => (
                        <button
                          key={time}
                          disabled={rescheduleSlots[time] || isRescheduleSlotPassed(time)}
                          onClick={() => handleReschedule(time)}
                          className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                            rescheduleSlots[time] || isRescheduleSlotPassed(time)
                              ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-800/40 dark:border-slate-800"
                              : "bg-blue-50 border-blue-200 hover:bg-blue-600 hover:text-white text-blue-600 hover:scale-[1.02] dark:bg-blue-950/30"
                          }`}
                        >
                          {time} {rescheduleSlots[time] ? "(Booked)" : isRescheduleSlotPassed(time) ? "(Passed)" : ""}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-4 border border-dashed rounded-2xl text-center text-slate-400">
                      <p className="text-xs font-bold">No slots opened</p>
                      <p className="text-[10px]">You haven't opened availability slots for this date.</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VetDashboard;
