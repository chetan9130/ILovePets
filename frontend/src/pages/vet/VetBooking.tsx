import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import axios from "../../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Stethoscope, Calendar, Clock, User, ShieldAlert, Loader2, ArrowLeft, CheckCircle2, Video, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { openRazorpayModal } from "@/lib/razorpay";

const VetBooking = () => {
  const { vetId } = useParams<{ vetId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [vetName, setVetName] = useState("Veterinarian");
  const [vetFee, setVetFee] = useState(500);
  const [vetSpecialty, setVetSpecialty] = useState("General Veterinary Care");
  const [date, setDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slots, setSlots] = useState<Record<string, boolean>>({});
  const [hasSlots, setHasSlots] = useState(false);
  const [loadingVet, setLoadingVet] = useState(true);

  const isSlotPassed = (slotTime: string) => {
    if (!date) return false;
    const now = new Date();
    
    // Format current date to yyyy-MM-dd
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const formattedToday = `${year}-${month}-${day}`;

    if (date === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  // Form states
  const [petName, setPetName] = useState("");
  const [petType, setPetType] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch Vet details
  useEffect(() => {
    if (!vetId) return;
    setLoadingVet(true);
    axios
      .get(`/vets/${vetId}`)
      .then((res) => {
        setVetName(res.data.name);
        if (res.data.fee) {
          setVetFee(res.data.fee);
        }
        if (res.data.specialties && res.data.specialties.length > 0) {
          setVetSpecialty(res.data.specialties[0]);
        }
      })
      .catch((err) => {
        console.error(err);
        toast({ title: "Failed to load Vet details", variant: "destructive" });
      })
      .finally(() => setLoadingVet(false));
  }, [vetId]);

  // Fetch availability slots from MongoDB
  useEffect(() => {
    if (!vetId || !date) {
      setSlots({});
      setHasSlots(false);
      setSelectedSlot("");
      return;
    }

    axios
      .get(`/vets/${vetId}/slots/${date}`)
      .then((res) => {
        setSlots(res.data.slots || {});
        setHasSlots(true);
        setSelectedSlot("");
      })
      .catch(() => {
        setSlots({});
        setHasSlots(false);
        setSelectedSlot("");
      });
  }, [date, vetId]);

  const handleSlotSelect = (time: string) => {
    if (slots[time] || isSlotPassed(time)) return;
    setSelectedSlot(time);
  };

  const handleBookingSubmit = async (timeToBook?: string) => {
    const chosenTime = timeToBook || selectedSlot;

    if (!date) {
      toast({ title: "Please select a date first", variant: "destructive" });
      return;
    }

    if (!chosenTime) {
      toast({ title: "Please select an available time slot", variant: "destructive" });
      return;
    }

    if (isSlotPassed(chosenTime)) {
      toast({ title: "Selected time slot has already passed", variant: "destructive" });
      return;
    }

    if (!petName.trim() || !petType.trim() || !reason.trim()) {
      toast({ title: "Please fill out all pet and consult fields first", variant: "destructive" });
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    if (!user?._id) {
      toast({ title: "Please login to book an appointment", variant: "destructive" });
      navigate("/login");
      return;
    }

    try {
      setLoading(true);

      // 1. Post appointment to MongoDB
      const apptRes = await axios.post("/appointments", {
        userId: user._id,
        vetId,
        petName,
        petType,
        ownerName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "Anonymous",
        phone: user.phone || "",
        appointmentType: "Initial Consultation",
        date: date,
        time: chosenTime,
        intakeForm: { reason },
        amount: vetFee,
      });

      const appointment = apptRes.data?.appointment || apptRes.data;

      // 2. Mark the slot as booked in MongoDB slots database
      await axios.put(`/vets/${vetId}/slots/${date}/book`, {
        time: chosenTime,
      }).catch((e) => console.warn("Slot already booked or failed:", e));

      // 3. If fee > 0, Open Razorpay Gateway Modal
      if (vetFee > 0 && appointment?._id) {
        try {
          const payOrderRes = await axios.post("/payments/create-order", {
            userId: user._id,
            module: "VIDEO_CONSULTATION",
            referenceId: appointment._id,
            referenceType: "Appointment",
            amount: vetFee,
            providerId: vetId,
            providerType: "vet",
          });

          const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

          await openRazorpayModal({
            key: keyId || "rzp_test_placeholder",
            amount: Math.round(vetFee * 100),
            currency: "INR",
            name: `Dr. ${vetName}`,
            description: `Telehealth Consultation Fee (${date} ${chosenTime})`,
            order_id: razorpayOrderId,
            prefill: {
              name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "Pet Parent",
              contact: user.phone || "",
              email: user.email || "",
            },
            theme: { color: "#ED0027" },
            handler: async (response) => {
              try {
                await axios.post("/payments/verify", {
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
                title: "✅ Consultation Confirmed & Paid!",
                description: `Successfully booked appointment with Dr. ${vetName} at ${chosenTime}`,
              });
              navigate("/my-appointments");
            },
          });
          return;
        } catch (payErr) {
          console.warn("Payment gateway launch fallback:", payErr);
        }
      }

      toast({
        title: "✅ Booking Confirmed!",
        description: `Successfully booked appointment with Dr. ${vetName} at ${chosenTime}`,
      });

      navigate("/my-appointments");
    } catch (err: any) {
      console.error(err);
      toast({ 
        title: "Failed to confirm booking", 
        description: err.response?.data?.error || "Please try again later.",
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 flex flex-col font-sans">
      <Helmet>
        <title>Book Vet Appointment | Telehealth Consultation | ILovePets</title>
      </Helmet>
      <Header />
      
      <main className="flex-grow pt-24 sm:pt-28 pb-12 sm:pb-16 px-3 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-3xl">
          
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft size={15} /> Back to Doctors
          </button>

          <div className="glass-card p-4 sm:p-6 md:p-8 w-full rounded-2xl sm:rounded-3xl border border-white/60 dark:border-gray-800/80 shadow-xl relative overflow-hidden bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl">
            
            {/* Header / Doctor Banner */}
            <div className="text-center mb-6 sm:mb-8 pb-5 border-b border-gray-150 dark:border-gray-800">
              <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 mb-3">
                <Stethoscope size={24} className="sm:size-7" />
              </div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-sora text-slate-900 dark:text-white">
                {loadingVet ? "Loading Vet..." : `Dr. ${vetName.replace(/^Dr\.?\s*/i, "")}`}
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
                {vetSpecialty}
              </p>
              
              <div className="flex flex-wrap justify-center gap-2 items-center mt-3 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider text-[10px] sm:text-[11px] flex items-center gap-1">
                  <Video size={12} /> Video Consultation
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold text-[10px] sm:text-[11px]">
                  Fee: ₹{vetFee}
                </span>
              </div>
            </div>

            {/* Form & Slot Picker Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Left Column: Form Info */}
              <div className="space-y-4">
                <h2 className="font-extrabold text-sm border-b pb-2 text-slate-800 dark:text-slate-200 flex items-center gap-2 font-sora">
                  <User size={15} className="text-blue-600" /> Pet & Consultation Info
                </h2>
                
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Pet Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Max, Bella"
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Pet Type *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Dog, Cat, Bird"
                    value={petType}
                    onChange={(e) => setPetType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Reason for Consultation *
                  </label>
                  <textarea
                    placeholder="Describe symptoms, vaccination checkup, or dietary questions..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition resize-none"
                    rows={3}
                  />
                </div>
              </div>

              {/* Right Column: Date & Slot Picker */}
              <div className="space-y-4">
                <h2 className="font-extrabold text-sm border-b pb-2 text-slate-800 dark:text-slate-200 flex items-center gap-2 font-sora">
                  <Calendar size={15} className="text-blue-600" /> Choose Date & Slot
                </h2>
                
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
                    Select Date *
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Available Slots
                    </label>
                    {selectedSlot && (
                      <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                        Selected: {selectedSlot}
                      </span>
                    )}
                  </div>

                  {!date ? (
                    <div className="text-xs text-gray-400 text-center py-6 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl bg-gray-50/50 dark:bg-gray-900/30">
                      <Clock size={18} className="mx-auto mb-1 text-gray-300 dark:text-gray-600" />
                      Please select an appointment date first
                    </div>
                  ) : hasSlots && Object.keys(slots).length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                      {Object.keys(slots).map((time) => {
                        const isBooked = slots[time] || isSlotPassed(time);
                        const isSelected = selectedSlot === time;
                        return (
                          <button
                            type="button"
                            key={time}
                            disabled={isBooked || loading}
                            onClick={() => handleSlotSelect(time)}
                            className={`py-2.5 px-2 text-xs font-bold rounded-xl border transition-all text-center flex flex-col items-center justify-center ${
                              isBooked
                                ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed dark:bg-gray-800/40 dark:border-gray-800"
                                : isSelected
                                ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20 ring-2 ring-blue-500/30"
                                : "bg-blue-50/60 border-blue-200 hover:bg-blue-600 hover:text-white text-blue-700 dark:bg-blue-950/30 dark:border-blue-900/50 dark:text-blue-300"
                            }`}
                          >
                            <span>{time}</span>
                            <span className="text-[9px] font-normal opacity-80">
                              {slots[time] ? "Booked" : isSlotPassed(time) ? "Passed" : isSelected ? "Selected" : "Open"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-5 border border-dashed border-gray-200 dark:border-gray-800 rounded-xl text-center text-gray-400 bg-gray-50/50 dark:bg-gray-900/30">
                      <ShieldAlert size={20} className="mb-1 text-amber-500" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No slots available</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">No open availability slots for this date.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Payment Method Notice */}
            <div className="mt-6 p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-150 dark:border-blue-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                  <CreditCard size={18} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Prepaid Video Telehealth Consultation
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    UPI, Cards & NetBanking via Razorpay. Real-time video room access included.
                  </p>
                </div>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto border-t sm:border-t-0 border-blue-200/50 pt-2 sm:pt-0">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Consult Fee</span>
                <span className="text-lg font-black text-blue-600 dark:text-blue-400 font-sora">
                  ₹{vetFee}
                </span>
              </div>
            </div>

            {/* Submit Action Button */}
            <div className="mt-6 pt-4 border-t border-gray-150 dark:border-gray-800">
              <button
                type="button"
                disabled={loading || !date || (!selectedSlot && !hasSlots)}
                onClick={() => handleBookingSubmit()}
                className="w-full py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Processing Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} /> Confirm & Pay ₹{vetFee}
                  </>
                )}
              </button>
            </div>

            {loading && (
              <div className="absolute inset-0 bg-white/70 dark:bg-gray-950/70 backdrop-blur-sm flex items-center justify-center z-20">
                <div className="flex flex-col items-center gap-2">
                  <Loader2 className="animate-spin text-blue-600" size={36} />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Securing your consultation...</span>
                </div>
              </div>
            )}

          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default VetBooking;

