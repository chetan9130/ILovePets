import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import AuthLayout from "@/components/AuthLayout";
import axios from "../lib/axios";
import {
  User as UserIcon,
  Stethoscope,
  Store,
  Shield,
  Briefcase,
  AlertCircle,
  CheckCircle,
  Truck,
} from "lucide-react";

type Role = "user" | "vet" | "vendor" | "agent" | "delivery" | "admin";

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Role>("user");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleTabChange = (role: Role) => {
    setActiveTab(role);
    setError("");
    setSuccess("");
    setPhone("");
    setEmail("");
    setPassword("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (activeTab === "user") {
        // User Login (Phone + Password)
        const res = await axios.post("/login", { phone, password });
        if (res.data.success) {
          setSuccess("Login successful! Redirecting to home...");
          localStorage.setItem("user", JSON.stringify(res.data.user));
          setTimeout(() => {
            window.location.href = "/";
          }, 1500);
        } else {
          setError(res.data.error || "Login failed");
        }
      } else if (activeTab === "vet") {
        // Vet Login (Phone only)
        const res = await axios.post("/auth/vet/login", { phone });
        if (res.data.success) {
          setSuccess("Vet authorization successful! Redirecting...");
          localStorage.setItem("vet", JSON.stringify(res.data.vet));
          setTimeout(() => {
            window.location.href = "/vet/dashboard";
          }, 1500);
        } else {
          setError(res.data.message || "Vet login failed");
        }
      } else if (activeTab === "vendor") {
        // Vendor Login (Phone only)
        const res = await axios.post("/vendor-login", { phone });
        if (res.data.success) {
          setSuccess("Vendor authorization successful! Redirecting...");
          localStorage.setItem("vendor", JSON.stringify(res.data.vendor));
          setTimeout(() => {
            window.location.href = "/vendor/dashboard";
          }, 1500);
        } else {
          setError(res.data.message || "Vendor login failed");
        }
      } else if (activeTab === "agent") {
        // Agent Login (Email/Phone + Password)
        const res = await axios.post("/agent-login", {
          emailOrPhone: email || phone,
          password,
        });
        if (res.data.success) {
          setSuccess("Agent login successful! Redirecting...");
          localStorage.setItem("agent", JSON.stringify(res.data.agent));
          setTimeout(() => {
            window.location.href = "/agent/dashboard";
          }, 1500);
        } else {
          setError(res.data.error || "Agent login failed");
        }
      } else if (activeTab === "delivery") {
        // Delivery Partner Login (Email/Phone + Password)
        const res = await axios.post("/delivery-login", {
          emailOrPhone: email || phone,
          password,
        });
        if (res.data.success) {
          setSuccess("Delivery Partner login successful! Redirecting...");
          localStorage.setItem("delivery", JSON.stringify(res.data.deliveryPartner));
          setTimeout(() => {
            window.location.href = "/delivery/dashboard";
          }, 1500);
        } else {
          setError(res.data.error || "Delivery Partner login failed");
        }
      } else if (activeTab === "admin") {
        // Admin Login (Email + Password)
        const res = await axios.post("/adminlogin", { email, password });
        if (res.data.message === "Login successful") {
          setSuccess("Admin login successful! Redirecting to panel...");
          localStorage.setItem("admin", JSON.stringify(res.data.user || res.data.admin));
          setTimeout(() => {
            window.location.href = "/admin/dashboard";
          }, 1500);
        } else {
          setError(res.data.error || "Admin login failed");
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Authorization failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Helmet>
        <title>Login | Sign In | ILovePets</title>
      </Helmet>

      <motion.div
        className="w-full max-w-xl z-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-[10px] shadow-[0_8px_30px_rgba(20,20,20,0.06)] border border-line dark:border-gray-700/30 px-6 py-8 md:px-10 md:py-9">
          <div className="flex justify-center mb-6 lg:hidden">
            <img
              src="/brand/logo.webp"
              alt="ILovePets"
              className="h-12 md:h-14 object-contain"
            />
          </div>
 
          <h1 className="text-3xl md:text-[34px] font-bold font-sora text-center text-osc-slate dark:text-white mb-2">
            Welcome back
          </h1>
          <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6 font-medium">
            Access your portal to explore deals, manage appointments, or track sales.
          </p>
 
          {/* Unified Login Role Tabs */}
          <div className="grid grid-cols-3 md:grid-cols-6 gap-1.5 bg-gray-100/60 dark:bg-gray-900/60 p-1.5 rounded-lg mb-6">
            {(["user", "vet", "vendor", "agent", "delivery", "admin"] as Role[]).map((role) => (
              <button
                key={role}
                onClick={() => handleTabChange(role)}
                className={`flex flex-col items-center justify-center gap-1.5 py-3 rounded-[12px] transition-all duration-200 ${
                  activeTab === role
                    ? "bg-white dark:bg-gray-800 text-osc-blue dark:text-blue-400 shadow-sm font-bold"
                    : "text-gray-500 hover:text-osc-blue dark:text-gray-400 hover:bg-white/30 dark:hover:bg-gray-800/30 text-xs font-semibold"
                }`}
              >
                {role === "user" && <UserIcon className="h-4 w-4" />}
                {role === "vet" && <Stethoscope className="h-4 w-4" />}
                {role === "vendor" && <Store className="h-4 w-4" />}
                {role === "agent" && <Briefcase className="h-4 w-4" />}
                {role === "delivery" && <Truck className="h-4 w-4" />}
                {role === "admin" && <Shield className="h-4 w-4" />}
                <span className="capitalize text-[10px] whitespace-nowrap">{role === "delivery" ? "Delivery" : role}</span>
              </button>
            ))}
          </div>
 
          {/* Error / Success Alerts */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-4 mb-4 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/20 text-sm"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
 
          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-4 mb-4 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/20 text-sm"
            >
              <CheckCircle className="h-5 w-5 flex-shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}
 
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Field: Phone (for User, Vet, Vendor, Agent fallback) */}
            {(activeTab === "user" || activeTab === "vet" || activeTab === "vendor" || activeTab === "agent" || activeTab === "delivery") && (
              <div>
                <label className="block text-sm font-bold text-osc-slate dark:text-gray-300 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  maxLength={10}
                  required
                  className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                />
              </div>
            )}
 
            {/* Field: Email (for Agent primary or Admin) */}
            {(activeTab === "admin" || (activeTab === "agent" && !phone) || (activeTab === "delivery" && !phone)) && (
              <div>
                <label className="block text-sm font-bold text-osc-slate dark:text-gray-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required={activeTab === "admin"}
                  className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                />
              </div>
            )}
 
            {/* Field: Password (for User, Agent, Admin, Delivery) */}
            {(activeTab === "user" || activeTab === "agent" || activeTab === "delivery" || activeTab === "admin") && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-bold text-osc-slate dark:text-gray-300">
                    Password
                  </label>
                  {activeTab === "user" && (
                    <a
                      href="/forgot-password"
                      className="text-xs text-osc-blue dark:text-blue-400 font-semibold hover:underline"
                    >
                      Forgot password?
                    </a>
                  )}
                </div>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                />
              </div>
            )}
 
            {/* Extra context help info for phone-only logins */}
            {(activeTab === "vet" || activeTab === "vendor") && (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                * Authorization for {activeTab}s utilizes registered mobile numbers only. No password required.
              </p>
            )}
 
            <motion.button
              type="submit"
              disabled={loading}
              className="w-full mt-4 py-3.5 bg-gradient-to-r from-osc-blue to-osc-cyan hover:opacity-95 text-white rounded-lg font-bold shadow-md shadow-blue-500/10 hover:shadow-lg hover:shadow-blue-500/15 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              whileTap={{ scale: 0.98 }}
            >
              {loading ? "Authenticating..." : `Login as ${activeTab.toUpperCase()}`}
            </motion.button>
          </form>
 
          {activeTab === "user" && (
            <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
              New here?{" "}
              <a
                href="/register"
                className="text-osc-blue dark:text-blue-400 font-bold hover:underline"
              >
                Create a user account
              </a>
            </p>
          )}
        </div>
      </motion.div>
    </AuthLayout>
  );
};

export default Login;
