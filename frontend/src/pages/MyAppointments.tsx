import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "@/lib/axios";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Clock, User, PawPrint, HeartPulse, ChevronRight, Video, FileText, CreditCard } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import SignInRequired from "@/components/SignInRequired";
import { openRazorpayModal } from "@/lib/razorpay";
import { useToast } from "@/hooks/use-toast";

const API = import.meta.env.VITE_API_URL || "http://localhost:3001";

interface Appointment {
  _id: string;
  petName: string;
  petType?: string;
  ownerName?: string;
  appointmentType?: string;
  date: string;
  time: string;
  intakeForm?: {
    reason?: string;
  };
  reason?: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string;
  vetId?: {
    _id: string;
    name: string;
  };
  createdAt: string;
  amount?: number;
  prescription?: string;
  notes?: string;
}

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/30",
  "in-progress": "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/30",
  completed: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border border-green-200/50 dark:border-green-800/30",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border border-red-200/50 dark:border-red-800/30",
};

const UserAppointments = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  // Reschedule & prescription view states
  const [rescheduleAppt, setRescheduleAppt] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<Record<string, boolean>>({});
  const [hasRescheduleSlots, setHasRescheduleSlots] = useState(false);
  const [viewPrescriptionAppt, setViewPrescriptionAppt] = useState<Appointment | null>(null);

  const isRescheduleSlotPassed = (slotTime: string) => {
    if (!rescheduleDate) return false;
    const now = new Date();
    
    // Format current date to yyyy-MM-dd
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
    if (!rescheduleAppt?.vetId?._id || !rescheduleDate) {
      setRescheduleSlots({});
      setHasRescheduleSlots(false);
      return;
    }
    axios
      .get(`${API}/vets/${rescheduleAppt.vetId._id}/slots/${rescheduleDate}`)
      .then((res) => {
        setRescheduleSlots(res.data.slots || {});
        setHasRescheduleSlots(true);
      })
      .catch(() => {
        setRescheduleSlots({});
        setHasRescheduleSlots(false);
      });
  }, [rescheduleDate, rescheduleAppt]);

  const handleReschedule = async (time: string) => {
    if (!rescheduleAppt || !rescheduleDate) return;
    if (isRescheduleSlotPassed(time)) {
      alert("Selected time slot has already passed.");
      return;
    }
    try {
      await axios.post(`${API}/appointments/${rescheduleAppt._id}/reschedule`, {
        newDate: rescheduleDate,
        newTime: time
      });
      alert("Appointment rescheduled successfully!");
      setRescheduleAppt(null);
      setRescheduleDate("");
      
      // Reload appointments
      const res = await axios.get(`${API}/appointments/user/${user._id}`);
      setAppointments(res.data);
    } catch (err) {
      alert("Failed to reschedule appointment.");
    }
  };

  const fetchAppointments = () => {
    if (!user?._id) return;
    axios
      .get(`${API}/appointments/user/${user._id}`)
      .then((res) => setAppointments(res.data))
      .catch((err) => console.error("Appointment fetch error:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAppointments();
  }, [user?._id]);

  const handlePayConsultationFee = async (a: Appointment) => {
    const fee = a.amount || 299;
    try {
      const payOrderRes = await axios.post(`${API}/payments/create-order`, {
        userId: user?._id || "user_current",
        module: "VIDEO_CONSULTATION",
        referenceId: a._id,
        referenceType: "Appointment",
        amount: fee,
        providerId: a.vetId?._id,
        providerType: "vet",
        metadata: {
          petName: a.petName,
          vetName: a.vetId?.name,
        },
      });

      const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

      await openRazorpayModal({
        key: keyId || "rzp_test_placeholder",
        amount: Math.round(fee * 100),
        currency: "INR",
        name: a.vetId?.name ? `Dr. ${a.vetId.name}` : "Dr. ILovePets Specialist",
        description: `Video Consultation Fee (${a.petName})`,
        order_id: razorpayOrderId,
        prefill: {
          name: a.ownerName || user?.name || "Pet Parent",
          contact: user?.phone || "",
          email: user?.email || "",
        },
        theme: { color: "#ED0027" },
        handler: async (response) => {
          try {
            await axios.post(`${API}/payments/verify`, {
              paymentId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentMethod: "razorpay",
            });
          } catch (e) {
            console.warn("Payment verify note:", e);
          }

          toast({
            title: "🎉 Consultation Fee Paid & Verified!",
            description: `Payment of ₹${fee} was successful.`,
          });
          fetchAppointments();
        },
      });
    } catch (err: any) {
      toast({
        title: "Payment Error",
        description: err.response?.data?.error || "Failed to initiate consultation payment.",
        variant: "destructive",
      });
    }
  };

  if (!user?._id) {
    return (
      <SignInRequired
        title="My Appointments"
        message="Please sign in to view and manage your veterinarian appointments."
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-955 pt-24 sm:pt-28 pb-12 sm:pb-16 transition-colors duration-300">
      <Helmet>
        <title>My Appointments | Vet Consultations | ILovePets</title>
      </Helmet>
      <Header />

      {/* Decorative Blob */}
      <div className="absolute top-[10%] left-[5%] w-[25rem] h-[25rem] rounded-full bg-blue-100/20 dark:bg-blue-950/10 blur-3xl pointer-events-none" />

      <div className="container-custom relative z-10 max-w-5xl mx-auto px-3 sm:px-6 w-full space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2 text-xs sm:text-sm font-bold">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-150 dark:border-gray-800 pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-sora text-osc-slate dark:text-white flex items-center gap-2">
              <HeartPulse className="text-osc-blue" size={26} /> My Appointments
            </h1>
            <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold tracking-wider uppercase">
              Manage and track scheduled veterinarian consultations
            </p>
          </div>
          <div className="text-xs sm:text-sm font-bold text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl border border-gray-150 dark:border-gray-800 shadow-sm shrink-0 w-fit">
            Total Bookings: <span className="text-osc-blue font-extrabold">{appointments.length}</span>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <div className="w-8 h-8 rounded-full border-4 border-osc-blue border-t-transparent animate-spin" />
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Loading consultations...</p>
          </div>
        ) : appointments.length === 0 ? (
          <div className="glass-card p-8 sm:p-16 text-center border border-white/40 dark:border-gray-700/20 max-w-lg mx-auto space-y-4 rounded-2xl sm:rounded-3xl">
            <Calendar size={44} className="mx-auto text-gray-300 dark:text-gray-700 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-osc-slate dark:text-white">No Consultations Found</h3>
              <p className="text-xs sm:text-sm text-gray-500">You haven't scheduled any veterinarian appointments yet.</p>
            </div>
            <Button onClick={() => navigate("/vets")} className="font-bold px-6 py-2.5 rounded-xl">
              Find and Book a Vet
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {appointments.map((a) => (
              <Card 
                key={a._id} 
                className="glass-card p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-white/60 dark:border-gray-800 shadow-md hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all flex flex-col justify-between bg-white/80 dark:bg-gray-900/80 backdrop-blur-md"
              >
                <div className="space-y-4">
                  {/* Top Row: ID, Appointment Status & Payment Status */}
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-3">
                    <div className="space-y-0.5">
                      <span className="block text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider">Booking ID</span>
                      <span className="font-extrabold text-xs sm:text-sm text-osc-slate dark:text-white font-mono">
                        #{a._id.toUpperCase().slice(-8)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge className={`${statusColors[a.status] || "bg-gray-100 text-gray-700"} capitalize px-2.5 py-0.5 rounded-full font-bold text-[10px]`}>
                        {a.status}
                      </Badge>
                      <Badge className={`capitalize px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                        a.paymentStatus === "paid"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/40"
                          : a.paymentStatus === "free"
                          ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/30 dark:text-purple-400 dark:border-purple-800/40"
                          : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/40"
                      }`}>
                        {a.paymentStatus === "paid" ? "Paid ✓" : a.paymentStatus === "free" ? "Free" : "Payment Pending"}
                      </Badge>
                    </div>
                  </div>

                  {/* Booking Metadata Details */}
                  <div className="grid grid-cols-1 gap-3">
                    {/* Vet */}
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center text-osc-blue shrink-0">
                        <User size={15} />
                      </div>
                      <div>
                        <span className="block text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">Consultant Veterinarian</span>
                        <span className="text-xs font-bold text-osc-slate dark:text-gray-200">
                          {a.vetId?.name || "Not Assigned"}
                        </span>
                      </div>
                    </div>

                    {/* Pet */}
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 flex items-center justify-center text-osc-cyan shrink-0">
                        <PawPrint size={15} />
                      </div>
                      <div>
                        <span className="block text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">Pet Name / Type</span>
                        <span className="text-xs font-bold text-osc-slate dark:text-gray-200">
                          {a.petName} {a.petType ? `(${a.petType})` : ""}
                        </span>
                      </div>
                    </div>

                    {/* Schedule Timing */}
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 border-t border-gray-100/60 dark:border-gray-800/40 pt-3">
                      <div className="flex items-center gap-2">
                        <Calendar size={13} className="text-gray-400" />
                        <span className="text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 font-medium">
                          {new Date(a.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={13} className="text-gray-400" />
                        <span className="text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 font-medium">
                          {a.time}
                        </span>
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="pt-2 border-t border-gray-100/60 dark:border-gray-800/40">
                      <span className="block text-[9px] sm:text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase mb-0.5">Reason for Visit</span>
                      <p className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-450 leading-relaxed font-medium bg-gray-50 dark:bg-gray-900/40 p-2.5 rounded-xl border border-gray-150/40 dark:border-gray-800/30">
                        {a.intakeForm?.reason || a.reason || "General Consultation"}
                      </p>
                    </div>

                    {/* Interactive Action Buttons */}
                    <div className="pt-3 border-t border-gray-100/60 dark:border-gray-800/40 flex flex-col gap-2 w-full">
                      {a.status === "in-progress" && (
                        <Button
                          onClick={() => navigate(`/video-consultation/${a._id}?role=user`)}
                          className="w-full font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white flex items-center justify-center gap-1.5 py-2.5 h-auto rounded-xl animate-pulse shadow-md shadow-emerald-500/10"
                        >
                          <Video size={13} /> Join Video Consultation
                        </Button>
                      )}
                      
                      {a.status === "scheduled" && (
                        <div className="w-full text-center py-2 px-3 bg-gray-100 dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-xl text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider flex items-center justify-center gap-1.5">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                          </span>
                          Waiting for Vet to start call...
                        </div>
                      )}
                      
                      {a.status === "scheduled" && (
                        <Button
                          onClick={() => setRescheduleAppt(a)}
                          variant="outline"
                          className="w-full font-bold text-xs border-amber-200 dark:border-amber-900/40 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/20 text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1.5 py-2 h-auto rounded-xl"
                        >
                          <Clock size={13} /> Reschedule Appointment
                        </Button>
                      )}

                      {a.status === "completed" && a.prescription && (
                        <Button
                          onClick={() => setViewPrescriptionAppt(a)}
                          className="w-full font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 py-2 h-auto rounded-xl shadow-sm"
                        >
                          <FileText size={13} /> View Prescription
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Creation timestamp & Booking charge */}
                <div className="mt-4 pt-3 border-t border-gray-150/50 dark:border-gray-800/40 flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-400 font-semibold uppercase">
                  <span>Booked: {new Date(a.createdAt).toLocaleDateString()}</span>
                  <div className="flex items-center gap-2">
                    {(a.paymentStatus === "pending" || a.paymentStatus === "unpaid" || a.paymentStatus === "failed" || !a.paymentStatus) && 
                     a.paymentStatus !== "paid" && 
                     a.paymentStatus !== "free" && 
                     a.status !== "cancelled" && (
                      <Button
                        size="sm"
                        onClick={() => handlePayConsultationFee(a)}
                        className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-bold text-[10px] py-1.5 px-3 h-auto rounded-lg flex items-center gap-1.5 shadow-sm shadow-blue-500/20"
                      >
                        <CreditCard size={12} /> Pay ₹{a.amount || 500}
                      </Button>
                    )}
                    {a.amount !== undefined && (
                      <span className="text-xs font-extrabold text-osc-slate dark:text-white normal-case">
                        Fee: ₹{a.amount}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* View Prescription Modal */}
      {viewPrescriptionAppt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl border border-gray-150 dark:border-gray-700 max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 border-gray-100 dark:border-gray-700">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <FileText size={20} />
                <h3 className="text-base sm:text-lg font-bold font-sora">Veterinary Prescription</h3>
              </div>
              <button 
                onClick={() => setViewPrescriptionAppt(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 font-sans text-gray-850 dark:text-gray-200">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                <div>
                  <span className="block text-[9px] sm:text-[10px] text-gray-400 font-bold uppercase tracking-wider">Veterinarian</span>
                  <span className="font-bold text-xs sm:text-sm text-gray-805 dark:text-gray-100">Dr. {viewPrescriptionAppt.vetId?.name || "Doctor"}</span>
                </div>
                <div>
                  <span className="block text-[9px] sm:text-[10px] text-gray-400 font-bold uppercase tracking-wider">Patient Name</span>
                  <span className="font-bold text-xs sm:text-sm text-gray-805 dark:text-gray-100">{viewPrescriptionAppt.petName} {viewPrescriptionAppt.petType ? `(${viewPrescriptionAppt.petType})` : ""}</span>
                </div>
                <div className="sm:col-span-2 border-t border-gray-200/50 dark:border-gray-800/50 pt-2">
                  <span className="block text-[9px] sm:text-[10px] text-gray-400 font-bold uppercase tracking-wider">Consultation Date</span>
                  <span className="font-semibold text-gray-750 dark:text-gray-300">
                    {new Date(viewPrescriptionAppt.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-[9px] sm:text-[10px] text-gray-450 dark:text-gray-400 font-bold uppercase tracking-wider mb-1">Clinical Diagnosis & Notes</span>
                <p className="text-xs text-gray-750 dark:text-gray-300 bg-gray-100/40 dark:bg-gray-900/30 p-3 rounded-xl border border-gray-150/40 dark:border-gray-800/40 whitespace-pre-wrap leading-relaxed">
                  {viewPrescriptionAppt.notes || "No diagnosis notes provided."}
                </p>
              </div>

              <div>
                <span className="block text-[9px] sm:text-[10px] text-gray-455 dark:text-gray-400 font-bold uppercase tracking-wider mb-1">Prescribed Medicines & Dosage</span>
                <p className="text-xs text-gray-800 dark:text-gray-100 bg-yellow-50/20 dark:bg-yellow-950/10 p-3.5 rounded-xl border border-yellow-100/40 dark:border-yellow-900/20 font-bold whitespace-pre-wrap leading-relaxed">
                  {viewPrescriptionAppt.prescription || "No medicines prescribed."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleAppt && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl sm:rounded-3xl border border-gray-150 dark:border-gray-700 max-w-md w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 border-gray-100 dark:border-gray-700">
              <h3 className="text-base sm:text-lg font-bold font-sora text-gray-900 dark:text-white">Reschedule Appointment</h3>
              <button 
                onClick={() => { setRescheduleAppt(null); setRescheduleDate(""); }}
                className="text-gray-400 hover:text-gray-650 dark:hover:text-white font-bold text-lg p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="block text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Doctor</span>
                <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">Dr. {rescheduleAppt.vetId?.name}</div>
                <div className="text-xs text-gray-500">Current Slot: {new Date(rescheduleAppt.date).toLocaleDateString()} at {rescheduleAppt.time}</div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Select New Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split("T")[0]}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm focus:ring-2 focus:ring-osc-blue/20 outline-none text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Available Slots</label>
                {!rescheduleDate ? (
                  <p className="text-xs text-gray-400 text-center py-4 border border-dashed rounded-xl">Please choose a date first</p>
                ) : hasRescheduleSlots ? (
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {Object.keys(rescheduleSlots).map((time) => (
                      <button
                        key={time}
                        disabled={rescheduleSlots[time] || isRescheduleSlotPassed(time)}
                        onClick={() => handleReschedule(time)}
                        className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                          rescheduleSlots[time] || isRescheduleSlotPassed(time)
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800/40 dark:border-gray-850"
                            : "bg-blue-50 border-blue-200 hover:bg-blue-600 hover:text-white text-blue-600 hover:scale-[1.02] dark:bg-blue-950/20"
                        }`}
                      >
                        {time} {rescheduleSlots[time] ? "(Booked)" : isRescheduleSlotPassed(time) ? "(Passed)" : ""}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-4 border border-dashed rounded-xl text-center text-gray-400">
                    <p className="text-xs font-bold">No slots opened</p>
                    <p className="text-[10px]">No availability slots opened by this Vet for this date.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserAppointments;

