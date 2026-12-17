import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "@/lib/axios";
import {
  Check,
  Calendar as CalendarIcon,
  Clock,
  FileText,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  User,
  Video,
  MapPin,
  Loader2,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { toast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useParams, useNavigate } from "react-router-dom";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL as API, cn } from "@/lib/utils";
import { openRazorpayModal } from "@/lib/razorpay";

export default function BookTherapist() {
  const { vetId } = useParams<{ vetId: string }>();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [therapists, setTherapists] = useState<any[]>([]);
  const [selectedTherapist, setSelectedTherapist] = useState<any | null>(null);
  const [selectedAppointmentType, setSelectedAppointmentType] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [isBooking, setIsBooking] = useState(false);

  // Slots state
  const [dbSlots, setDbSlots] = useState<Record<string, boolean>>({});
  const [hasSlots, setHasSlots] = useState(false);

  // Pet details state
  const [petName, setPetName] = useState("");
  const [petType, setPetType] = useState("");
  const [intakeForm, setIntakeForm] = useState({
    reason: "",
    previousTherapy: "",
    medications: "",
    concerns: "",
  });
  const [consentGiven, setConsentGiven] = useState(false);

  const isSlotPassed = (slotTime: string) => {
    if (!selectedDate) return false;
    const now = new Date();
    const formattedSelected = format(selectedDate, "yyyy-MM-dd");
    const formattedToday = format(now, "yyyy-MM-dd");

    if (formattedSelected === formattedToday) {
      const [slotHour, slotMin] = slotTime.split(":").map(Number);
      const currentHour = now.getHours();
      const currentMin = now.getMinutes();

      if (slotHour < currentHour) return true;
      if (slotHour === currentHour && slotMin < currentMin) return true;
    }
    return false;
  };

  /* ---------- STEPS ---------- */
  const steps = [
    { number: 1, title: "Select Vet", icon: User },
    { number: 2, title: "Appointment Type", icon: Video },
    { number: 3, title: "Date & Time", icon: CalendarIcon },
    { number: 4, title: "Intake Form", icon: FileText },
    { number: 5, title: "Payment", icon: CreditCard },
  ];

  /* ---------- MAP VET ---------- */
  const mapVet = (vet: any) => ({
    id: vet._id,
    name: vet.name.startsWith("Dr. ") ? vet.name : `Dr. ${vet.name}`,
    image: vet.photo
      ? (vet.photo.startsWith("http") || vet.photo.startsWith("data:") ? vet.photo : `${API}/${vet.photo}`)
      : "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=80&w=300&auto=format&fit=crop",
    experience: vet.experience || 5,
    specialties: vet.specialties || ["General Care"],
    languages: vet.languages || ["English"],
    rating: vet.rating || 5.0,
    reviews: vet.reviews || 128,
    location: vet.location || "Vadodara, Gujarat",
    about: vet.about || `Highly rated veterinarian with ${vet.experience || 5}+ years of experience in general pet care, vaccinations and preventive health.`,
    appointmentTypes: [
      {
        id: 1,
        name: "Initial Consultation",
        duration: 60,
        price: vet.fee || 150,
        description: "First-time consultation",
      },
      {
        id: 2,
        name: "Follow-up Session",
        duration: 45,
        price: Math.round((vet.fee || 150) * 0.4),
        description: "Regular follow-up",
      },
    ],
  });

  /* ---------- FETCH VETS ---------- */
  useEffect(() => {
    axios
      .get(`${API}/vets`)
      .then((res) => {
        setTherapists(res.data);
        if (vetId) {
          const found = res.data.find((v: any) => v._id === vetId);
          if (found) {
            const mapped = mapVet(found);
            setSelectedTherapist(mapped);
            setSelectedAppointmentType(mapped.appointmentTypes[0]); // default select
            setCurrentStep(2); // Skip Step 1
          }
        }
      })
      .catch(() =>
        toast({
          title: "Failed to load veterinarians",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, [vetId]);

  /* ---------- FETCH SLOTS FROM MONGODB ---------- */
  useEffect(() => {
    if (!selectedTherapist?.id || !selectedDate) {
      setDbSlots({});
      setHasSlots(false);
      return;
    }

    const formattedDate = format(selectedDate, "yyyy-MM-dd");
    
    axios.get(`${API}/vets/${selectedTherapist.id}/slots/${formattedDate}`)
      .then((res) => {
        setDbSlots(res.data.slots || {});
        setHasSlots(true);
      })
      .catch(() => {
        setDbSlots({});
        setHasSlots(false);
      });
  }, [selectedDate, selectedTherapist]);

  /* ---------- NAVIGATION ---------- */
  const handleNext = () => {
    if (currentStep === 1 && !selectedTherapist) {
      toast({ title: "Select a vet", variant: "destructive" });
      return;
    }
    if (currentStep === 2 && !selectedAppointmentType) {
      toast({ title: "Select appointment type", variant: "destructive" });
      return;
    }
    if (currentStep === 3) {
      if (!selectedDate || !selectedTime) {
        toast({ title: "Select date & time", variant: "destructive" });
        return;
      }
      if (isSlotPassed(selectedTime)) {
        toast({ title: "Selected time slot has already passed", variant: "destructive" });
        return;
      }
    }
    if (currentStep === 4) {
      if (!petName.trim() || !petType.trim() || !intakeForm.reason.trim()) {
        toast({ title: "Please fill out all fields", variant: "destructive" });
        return;
      }
      if (!consentGiven) {
        toast({ title: "Consent required", variant: "destructive" });
        return;
      }
    }
    if (currentStep === 5) {
      handleBooking();
      return;
    }
    setCurrentStep((p) => p + 1);
  };

  const handleBack = () => setCurrentStep((p) => p - 1);

  /* ---------- BOOK APPOINTMENT & PROCESS PAYMENT ---------- */
  const handleBooking = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      if (!user?._id) {
        toast({ title: "Please login to book an appointment", variant: "destructive" });
        return;
      }

      setIsBooking(true);
      const formattedDate = format(selectedDate!, "yyyy-MM-dd");
      const bookingFee = selectedAppointmentType.price || 0;

      // 1. Save appointment in MongoDB
      const apptRes = await axios.post(`${API}/appointments`, {
        userId: user._id,
        vetId: selectedTherapist.id,
        petName,
        petType,
        ownerName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "Anonymous",
        phone: user.phone || "",
        appointmentType: selectedAppointmentType.name,
        date: formattedDate,
        time: selectedTime,
        intakeForm,
        amount: bookingFee,
      });

      const appointment = apptRes.data?.appointment || apptRes.data;

      // 2. Mark slot as booked in MongoDB slots collection
      await axios.put(`${API}/vets/${selectedTherapist.id}/slots/${formattedDate}/book`, {
        time: selectedTime,
      }).catch((e) => console.warn("Slot already booked or failed:", e));

      // 3. If bookingFee > 0, Initiate Razorpay Payment Gateway
      if (bookingFee > 0 && appointment?._id) {
        try {
          const payOrderRes = await axios.post(`${API}/payments/create-order`, {
            userId: user._id,
            module: "VIDEO_CONSULTATION",
            referenceId: appointment._id,
            referenceType: "Appointment",
            amount: bookingFee,
            providerId: selectedTherapist.id,
            providerType: "vet",
            metadata: {
              petName,
              petType,
              vetName: selectedTherapist.name,
              consultType: selectedAppointmentType.name,
            },
          });

          const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

          await openRazorpayModal({
            key: keyId || "rzp_test_placeholder",
            amount: Math.round(bookingFee * 100),
            currency: "USD",
            name: selectedTherapist.name,
            description: `${selectedAppointmentType.name} (${formattedDate} at ${selectedTime})`,
            order_id: razorpayOrderId,
            prefill: {
              name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "Pet Parent",
              contact: user.phone || "",
              email: user.email || "",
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
                console.warn("Payment verification fallback:", e);
              }

              toast({
                title: "🎉 Consultation Paid & Confirmed!",
                description: `Appointment with ${selectedTherapist.name} confirmed for ${formattedDate} at ${selectedTime}`,
              });

              navigate("/my-appointments");
            },
          });
          return;
        } catch (payErr) {
          console.warn("Payment order creation note:", payErr);
        }
      }

      toast({
        title: "Booking Confirmed!",
        description: `Appointment with ${selectedTherapist.name} booked`,
      });

      // Navigate to My Appointments list page
      navigate("/my-appointments");
    } catch (err: any) {
      console.error(err);
      toast({ 
        title: "Booking failed", 
        description: err.response?.data?.error || "Failed to confirm appointment",
        variant: "destructive" 
      });
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas dark:bg-gray-950 font-sans flex flex-col">
      <Helmet>
        <title>Book a Veterinarian | Vet Appointment | ILovePets</title>
      </Helmet>
      <Header />

      <div className="container mx-auto max-w-5xl flex-grow flex flex-col px-3 sm:px-6 pt-24 sm:pt-28 pb-12 sm:pb-16">

        {/* ---------- STEPS PROGRESS STEPPER ---------- */}
        {/* Desktop / Tablet Stepper */}
        <div className="hidden sm:flex relative w-full max-w-3xl mx-auto items-center justify-between mb-8 md:mb-12">
          {/* Background Dotted Line */}
          <div className="absolute top-[22px] left-[5%] right-[5%] h-0 border-t-2 border-dashed border-gray-200 dark:border-gray-800 z-0" />
          
          {steps.map((step, idx) => {
            const isCompleted = currentStep > step.number;
            const isActive = currentStep === step.number;
            const Icon = step.icon;
            return (
              <div key={idx} className="flex-1 flex flex-col items-center relative">
                <div
                  className={cn(
                    "w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center border-2 transition-all relative z-10",
                    isCompleted || isActive
                      ? "bg-[#ED0027] border-[#ED0027] text-white shadow-md shadow-blue-500/25"
                      : "bg-white border-gray-200 text-gray-400 dark:bg-gray-900 dark:border-gray-800"
                  )}
                >
                  <Icon size={16} className="md:size-[18px]" />
                  {isCompleted && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full flex items-center justify-center text-white">
                      <Check size={8} className="stroke-[3]" />
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-[11px] md:text-xs mt-2 font-bold transition-colors whitespace-nowrap",
                    isActive ? "text-[#ED0027]" : "text-gray-400 dark:text-gray-500"
                  )}
                >
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mobile Compact Step Header */}
        <div className="flex sm:hidden flex-col gap-2 mb-6 max-w-md mx-auto w-full bg-white dark:bg-gray-900 p-3.5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-[#ED0027] flex items-center gap-1.5 font-sora">
              Step {currentStep} of 5:
            </span>
            <span className="font-bold text-slate-800 dark:text-slate-200">
              {steps[currentStep - 1]?.title}
            </span>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-100 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#ED0027] h-full transition-all duration-300 rounded-full"
              style={{ width: `${(currentStep / 5) * 100}%` }}
            />
          </div>

          <div className="flex justify-between items-center px-1 pt-1">
            {steps.map((step) => {
              const isCompleted = currentStep > step.number;
              const isActive = currentStep === step.number;
              return (
                <div
                  key={step.number}
                  className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all",
                    isCompleted || isActive
                      ? "bg-[#ED0027] text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                  )}
                >
                  {isCompleted ? <Check size={10} className="stroke-[3]" /> : step.number}
                </div>
              );
            })}
          </div>
        </div>

        {/* ---------- STEP CARD VIEWPORT ---------- */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl sm:rounded-xl border border-gray-150 dark:border-gray-800 shadow-sm p-4 sm:p-8 md:p-10 max-w-4xl mx-auto w-full min-h-[420px] flex flex-col justify-between">
          <div className="flex-grow">
            
            {/* ---------- STEP 1: Select Vet ---------- */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="text-left mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#141414] dark:text-white font-sans">
                    Select Vet
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mt-1">
                    Choose a trusted veterinarian for your pet's care.
                  </p>
                </div>

                {loading && (
                  <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                    <Loader2 className="animate-spin text-[#ED0027] mb-3" size={36} />
                    <p className="text-xs sm:text-sm font-medium">Fetching veterinarians...</p>
                  </div>
                )}

                {!loading && (
                  <div className="space-y-3.5">
                    {therapists.map((vet) => {
                      const t = mapVet(vet);
                      const isSelected = selectedTherapist?.id === t.id;
                      return (
                        <div key={t.id} className="space-y-3">
                          <div
                            onClick={() => {
                              setSelectedTherapist(t);
                              // Auto select default appointment type
                              setSelectedAppointmentType(t.appointmentTypes[0]);
                            }}
                            className={cn(
                              "cursor-pointer p-4 sm:p-6 rounded-2xl border-2 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-gray-900",
                              isSelected
                                ? "border-[#ED0027] ring-2 ring-[#ED0027]/10 shadow-md shadow-blue-50/50"
                                : "border-gray-200 hover:border-gray-300 dark:border-gray-800"
                            )}
                          >
                            <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 w-full sm:w-auto">
                              {/* Doctor Avatar with online indicator */}
                              <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
                                <img
                                  src={t.image}
                                  alt={t.name}
                                  className="w-full h-full rounded-full object-cover border border-gray-150/80 shadow-sm"
                                />
                                <span className="absolute bottom-0.5 right-1.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" />
                              </div>

                              {/* Details */}
                              <div className="space-y-1 text-left flex-grow">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="font-extrabold text-base sm:text-lg text-[#141414] dark:text-white font-sans">
                                    {t.name}
                                  </h4>
                                  <svg className="w-4 h-4 sm:w-5 sm:h-5 text-[#ED0027] fill-current shrink-0" viewBox="0 0 24 24">
                                    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                                  </svg>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-gray-500 font-semibold">
                                  <span className="flex items-center gap-1">
                                    <span className="text-amber-500">★</span> {t.rating.toFixed(1)} ({t.reviews} reviews)
                                  </span>
                                  <span className="text-gray-300">|</span>
                                  <span>{t.experience} yrs exp</span>
                                  <span className="text-gray-300">|</span>
                                  <span className="flex items-center gap-1">
                                    <MapPin size={12} className="text-gray-400" /> {t.location}
                                  </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  <span className="text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FFF1F2] text-[#ED0027]">
                                    General Care
                                  </span>
                                  <span className="text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EBFDF5] text-[#10B981]">
                                    Vaccination
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Radio Button & Select Hint */}
                            <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-800">
                              <span className="sm:hidden text-xs font-bold text-gray-400">
                                {isSelected ? "Selected" : "Tap to Select"}
                              </span>
                              <div className="relative flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-gray-300 select-none">
                                {isSelected && (
                                  <div className="w-3.5 h-3.5 rounded-full bg-[#ED0027]" />
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Why choose box */}
                          {isSelected && (
                            <div className="flex items-start gap-3 p-4 sm:p-5 rounded-2xl bg-[#FFF5F5] dark:bg-blue-950/20 text-[#A5031E] dark:text-blue-300 border border-blue-100/50 dark:border-blue-950 text-xs sm:text-sm text-left">
                              <div className="w-7 h-7 rounded-full bg-white dark:bg-blue-900/40 flex items-center justify-center shrink-0 shadow-sm">
                                <svg className="w-3.5 h-3.5 text-[#ED0027] fill-current" viewBox="0 0 24 24">
                                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                                </svg>
                              </div>
                              <div>
                                <h5 className="font-extrabold text-xs sm:text-sm mb-0.5">Why choose {t.name}?</h5>
                                <p className="text-[11px] sm:text-xs leading-relaxed text-gray-600 dark:text-gray-300">{t.about}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ---------- STEP 2: Appointment Type ---------- */}
            {currentStep === 2 && selectedTherapist && (
              <div className="space-y-6">
                <div className="text-left mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#141414] dark:text-white font-sans">
                    Appointment Type
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mt-1">
                    Choose the type of appointment that best suits your pet's needs.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {selectedTherapist.appointmentTypes.map((type: any) => {
                    const isSelected = selectedAppointmentType?.id === type.id;
                    return (
                      <div
                        key={type.id}
                        onClick={() => setSelectedAppointmentType(type)}
                        className={cn(
                          "cursor-pointer p-4 sm:p-6 rounded-2xl border-2 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-gray-900",
                          isSelected
                            ? "border-[#ED0027] ring-2 ring-[#ED0027]/10 shadow-md shadow-blue-50/50"
                            : "border-gray-200 hover:border-gray-300 dark:border-gray-800"
                        )}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 w-full sm:w-auto">
                          {/* Icon backdrop */}
                          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FFF1F2] dark:bg-blue-950/40 flex items-center justify-center text-[#ED0027] shrink-0">
                            {type.id === 1 ? (
                              <Stethoscope size={22} />
                            ) : (
                              <FileText size={22} />
                            )}
                          </div>

                          {/* Info */}
                          <div className="text-left space-y-1">
                            <h4 className="font-extrabold text-sm sm:text-base text-[#141414] dark:text-white font-sans">
                              {type.name}
                            </h4>
                            <p className="text-xs text-gray-500">{type.description}</p>
                            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] text-gray-400 font-bold">
                              <Clock size={12} /> {type.duration} mins
                            </span>
                          </div>
                        </div>

                        {/* Price & Radio Check */}
                        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-800">
                          <span className="text-lg sm:text-xl font-black text-[#ED0027]">${type.price}</span>
                          <div className="relative flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 border-gray-300 select-none">
                            {isSelected && (
                              <div className="w-3.5 h-3.5 rounded-full bg-[#ED0027]" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ---------- STEP 3: Date & Time ---------- */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="text-left mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#141414] dark:text-white font-sans">
                    Date & Time
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mt-1">
                    Select a convenient date and time slot for your appointment.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
                  <div className="border border-gray-150 dark:border-gray-800 rounded-2xl p-3 sm:p-4 bg-white dark:bg-gray-900 shadow-sm max-w-full sm:max-w-sm mx-auto w-full">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
                      className="mx-auto"
                    />
                  </div>
                  <div>
                    <h4 className="text-xs uppercase tracking-wider text-gray-400 font-bold mb-3 text-left">
                      Available Slots {selectedDate && `(${format(selectedDate, "MMM d")})`}
                    </h4>
                    {hasSlots && Object.keys(dbSlots).length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 max-h-60 overflow-y-auto pr-1">
                        {Object.keys(dbSlots).map((time) => {
                          const isBooked = dbSlots[time] || isSlotPassed(time);
                          const isSelected = selectedTime === time;
                          return (
                            <button
                              key={time}
                              disabled={isBooked}
                              onClick={() => setSelectedTime(time)}
                              className={cn(
                                "py-2.5 sm:py-3 px-3 text-xs font-bold rounded-xl border transition-all text-center",
                                isBooked
                                  ? "bg-gray-50 border-gray-150 text-gray-400 cursor-not-allowed dark:bg-gray-800/40 dark:border-gray-800"
                                  : isSelected
                                  ? "bg-[#ED0027] border-[#ED0027] text-white shadow-md shadow-blue-500/20"
                                  : "bg-white border-gray-200 text-gray-700 hover:border-gray-300 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200"
                              )}
                            >
                              <span>{time}</span>
                              <span className="block text-[9px] font-normal opacity-80 mt-0.5">
                                {dbSlots[time] ? "Booked" : isSlotPassed(time) ? "Passed" : isSelected ? "Selected" : "Open"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center p-6 sm:p-8 border border-dashed border-gray-250 dark:border-gray-800 rounded-2xl text-center text-gray-400 dark:text-gray-500 bg-gray-50/50 dark:bg-gray-900/30">
                        <Clock className="w-8 h-8 mb-2 text-gray-300 dark:text-gray-600" />
                        <p className="text-sm font-semibold">No slots available</p>
                        <p className="text-xs mt-1 text-gray-400">Dr. {selectedTherapist?.name.replace("Dr. ", "")} has no slots opened for the selected date.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ---------- STEP 4: Intake Form ---------- */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="text-left mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#141414] dark:text-white font-sans">
                    Intake Form
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mt-1">
                    Provide details about your pet and the reason for consultation.
                  </p>
                </div>

                <div className="space-y-4 max-w-lg mx-auto">
                  <div className="space-y-1.5 text-left">
                    <Label htmlFor="petName" className="text-xs font-semibold text-gray-500">Pet Name *</Label>
                    <Input
                      id="petName"
                      placeholder="e.g. Max, Bella"
                      value={petName}
                      onChange={(e) => setPetName(e.target.value)}
                      className="h-11 rounded-xl focus-visible:ring-[#ED0027]"
                    />
                  </div>
                  <div className="space-y-1.5 text-left">
                    <Label htmlFor="petType" className="text-xs font-semibold text-gray-500">Pet Type *</Label>
                    <Input
                      id="petType"
                      placeholder="e.g. Dog, Cat, Bird"
                      value={petType}
                      onChange={(e) => setPetType(e.target.value)}
                      className="h-11 rounded-xl focus-visible:ring-[#ED0027]"
                    />
                  </div>
                  <div className="space-y-1.5 text-left">
                    <Label htmlFor="reason" className="text-xs font-semibold text-gray-500">Reason for Appointment *</Label>
                    <Textarea
                      id="reason"
                      placeholder="Describe symptoms, vaccination updates, or checkup reasons..."
                      value={intakeForm.reason}
                      onChange={(e) =>
                        setIntakeForm({ ...intakeForm, reason: e.target.value })
                      }
                      rows={4}
                      className="rounded-xl focus-visible:ring-[#ED0027] resize-none"
                    />
                  </div>
                  <div className="flex items-center gap-2.5 pt-2 text-left">
                    <Checkbox
                      id="consent"
                      checked={consentGiven}
                      onCheckedChange={(v) => setConsentGiven(v as boolean)}
                      className="data-[state=checked]:bg-[#ED0027]"
                    />
                    <Label htmlFor="consent" className="text-xs cursor-pointer text-gray-500 font-semibold select-none leading-tight">
                      I consent to share my information and pet details with Dr. {selectedTherapist?.name.replace("Dr. ", "")}
                    </Label>
                  </div>
                </div>
              </div>
            )}

            {/* ---------- STEP 5: Payment Summary ---------- */}
            {currentStep === 5 && selectedAppointmentType && (
              <div className="space-y-6">
                <div className="text-left mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#141414] dark:text-white font-sans">
                    Payment & Review
                  </h3>
                  <p className="text-gray-500 text-xs sm:text-sm mt-1">
                    Review your booking details before secure checkout.
                  </p>
                </div>

                <div className="space-y-4 max-w-lg mx-auto border border-gray-150 dark:border-gray-800 p-4 sm:p-6 rounded-2xl bg-gray-50/50 dark:bg-gray-900/50 text-left shadow-sm">
                  <h4 className="text-base sm:text-lg font-bold border-b border-gray-150 dark:border-gray-800 pb-2.5 mb-4 text-[#141414] dark:text-white flex items-center justify-between">
                    <span>Booking Summary</span>
                    <span className="text-[10px] sm:text-xs font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                      Instant Confirmation
                    </span>
                  </h4>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="text-gray-400 font-medium">Veterinarian</span>
                      <span className="font-extrabold text-[#141414] dark:text-white text-right">{selectedTherapist.name}</span>
                    </div>
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="text-gray-400 font-medium">Pet Companion</span>
                      <span className="font-bold text-[#141414] dark:text-white text-right">{petName} ({petType})</span>
                    </div>
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="text-gray-400 font-medium">Appointment Date</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 text-right">
                        {selectedDate && format(selectedDate, "PP")} at {selectedTime}
                      </span>
                    </div>
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="text-gray-400 font-medium">Consult Type</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 text-right">{selectedAppointmentType.name}</span>
                    </div>

                    <div className="pt-3 border-t border-gray-150 dark:border-gray-800 space-y-2">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Consultation Fee</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">${selectedAppointmentType.price}</span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Platform Fee & Service</span>
                        <span className="font-semibold text-emerald-600">FREE</span>
                      </div>
                    </div>
                    
                    <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center mt-2">
                      <span className="font-extrabold text-xs sm:text-sm text-[#141414] dark:text-white">Total Payable Amount</span>
                      <span className="text-xl sm:text-2xl font-black text-[#ED0027]">
                        ${selectedAppointmentType.price}
                      </span>
                    </div>

                    <div className="pt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-[11px] text-gray-400 border-t border-gray-100 dark:border-gray-800">
                      <span>🔒 256-Bit SSL Encrypted</span>
                      <span>•</span>
                      <span>⚡ Razorpay Secure Gateway</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* ---------- BOTTOM NAVIGATION BUTTONS ---------- */}
          <div className="flex justify-between items-center pt-6 sm:pt-8 border-t border-gray-150 dark:border-gray-800 mt-6 sm:mt-8 shrink-0 gap-3">
            <Button
              variant="outline"
              disabled={currentStep === 1 || isBooking}
              onClick={handleBack}
              className="px-4 sm:px-6 py-2.5 sm:py-4 rounded-xl text-xs font-bold border-gray-250 text-gray-600 hover:bg-gray-50 flex items-center gap-1.5 h-auto"
            >
              <ChevronLeft size={16} /> Back
            </Button>
            <Button 
              disabled={isBooking}
              onClick={handleNext}
              className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-bold px-6 sm:px-8 py-2.5 sm:py-4 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-blue-500/20 h-auto"
            >
              {isBooking ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Processing...
                </>
              ) : currentStep === 5 ? (
                <>
                  Confirm & Pay <ChevronRight size={16} />
                </>
              ) : (
                <>
                  Continue <ChevronRight size={16} />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
}

