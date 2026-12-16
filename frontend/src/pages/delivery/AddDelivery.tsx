import React, { useState } from "react";
import axios from "../../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Truck, User, Mail, Lock, CheckCircle, Loader2, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AddDelivery = () => {
  const { toast } = useToast();
  const [partner, setPartner] = useState({ name: "", email: "", password: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner.name || !partner.email || !partner.password) {
      setMessage("Please fill all fields.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      
      const res = await axios.post("/api/admin/add-delivery-partner", partner);
      toast({ title: "Delivery Partner added successfully!" });
      setMessage("✅ Delivery Partner added successfully!");
      setPartner({ name: "", email: "", password: "", phone: "" });
    } catch (error) {
      setMessage("❌ Failed to add delivery partner.");
      toast({ title: "Failed to add partner", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 flex flex-col font-sans">
      <Header />
      
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[10%] right-[10%] w-[35rem] h-[35rem] rounded-full bg-blue-100/30 blur-3xl" />
        <div className="absolute bottom-[20%] left-[5%] w-[40rem] h-[40rem] rounded-full bg-cyan-100/20 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 flex items-center justify-center">
        <div className="glass-card p-8 w-full max-w-md border border-white/40 dark:border-gray-700/20 relative overflow-hidden">
          
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-full bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 flex items-center justify-center text-osc-blue mb-3">
              <Truck size={24} />
            </div>
            <h3 className="text-2xl font-bold font-sora text-osc-slate dark:text-white">Add Delivery Partner</h3>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wider">Logistics Team Onboarding</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            
            {/* Name */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Full Name</label>
              <div className="relative">
                <User size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="e.g. Jane Doe"
                  value={partner.name}
                  onChange={(e) => setPartner({ ...partner, name: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Email Address</label>
              <div className="relative">
                <Mail size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  placeholder="delivery@ilovepets.com"
                  value={partner.email}
                  onChange={(e) => setPartner({ ...partner, email: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                  required
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Phone Number</label>
              <div className="relative">
                <Phone size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={partner.phone}
                  onChange={(e) => setPartner({ ...partner, phone: e.target.value.replace(/\D/g, "") })}
                  maxLength={10}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Secure Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={partner.password}
                  onChange={(e) => setPartner({ ...partner, password: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                  required
                />
              </div>
            </div>

            {message && (
              <p className={`text-xs font-bold text-center mt-2 ${message.startsWith("✅") ? "text-green-600" : "text-red-500"}`}>
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3.5 mt-4 flex items-center justify-center gap-2 transform hover:scale-[1.02] transition-transform text-sm font-bold shadow-lg shadow-blue-500/10"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Register Delivery Partner"}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AddDelivery;
