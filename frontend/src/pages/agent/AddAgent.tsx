import React, { useState } from "react";
import axios from "../../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Briefcase, User, Mail, Lock, FileText, CheckCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AddAgent = () => {
  const { toast } = useToast();
  const [agent, setAgent] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agent.name || !agent.email || !agent.password) {
      setMessage("Please fill all fields.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");
      
      const res = await axios.post("/api/admin/add-agent", agent);
      toast({ title: "Field Agent added successfully!" });
      setMessage("✅ Agent added successfully!");
      setAgent({ name: "", email: "", password: "" });
      setPreview(null);
    } catch (error) {
      setMessage("❌ Failed to add agent.");
      toast({ title: "Failed to add agent", variant: "destructive" });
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
              <Briefcase size={24} />
            </div>
            <h3 className="text-2xl font-bold font-sora text-osc-slate dark:text-white">Add Field Agent</h3>
            <p className="text-xs text-gray-400 mt-1 font-semibold uppercase tracking-wider">Field Agent Registration</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            
            {/* Avatar Preview & Upload */}
            <div className="flex flex-col items-center mb-4">
              <img
                src={preview || "https://via.placeholder.com/150?text=Partner+Avatar"}
                alt="Profile Preview"
                className="w-24 h-24 object-cover rounded-full border border-gray-200 dark:border-gray-700 mb-3 shadow-sm"
              />
              <input
                id="profile"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="text-xs text-gray-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-[10px] file:font-bold file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 transition cursor-pointer"
              />
            </div>

            {/* Inputs */}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Full Name</label>
              <div className="relative">
                <User size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Partner name"
                  value={agent.name}
                  onChange={(e) => setAgent({ ...agent, name: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Email Address</label>
              <div className="relative">
                <Mail size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  placeholder="partner@ilovepets.com"
                  value={agent.email}
                  onChange={(e) => setAgent({ ...agent, email: e.target.value })}
                  className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-755 bg-transparent focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Secure Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={agent.password}
                  onChange={(e) => setAgent({ ...agent, password: e.target.value })}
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
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Register Field Agent"}
            </button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AddAgent;
