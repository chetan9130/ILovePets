import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import AuthLayout from "@/components/AuthLayout";
import axios from "../lib/axios";
import { isRoleSessionActive, ROLE_SESSION_META, startRoleSession } from "@/lib/session";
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

export type LoginRole = "user" | "vet" | "vendor" | "agent" | "delivery" | "admin";

interface LoginProps {
  role?: LoginRole;
}

const ROLE_CONFIG: Record<
  LoginRole,
  {
    pageTitle: string;
    badge: string;
    heading: string;
    subtitle: string;
    buttonLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  user: {
    pageTitle: "Sign In | ILovePets",
    badge: "Pet Parent Account",
    heading: "Welcome back",
    subtitle: "Sign in to manage your pets, track orders, and book appointments.",
    buttonLabel: "Sign In",
    Icon: UserIcon,
  },
  vet: {
    pageTitle: "Veterinarian Login | ILovePets",
    badge: "Veterinarian Portal",
    heading: "Veterinarian Sign In",
    subtitle: "Access your clinic schedule, video consultations, and patient records.",
    buttonLabel: "Sign In to Vet Portal",
    Icon: Stethoscope,
  },
  vendor: {
    pageTitle: "Vendor Login | ILovePets",
    badge: "Merchant Portal",
    heading: "Vendor Sign In",
    subtitle: "Manage your pet store catalog, orders, and payouts.",
    buttonLabel: "Sign In to Vendor Portal",
    Icon: Store,
  },
  agent: {
    pageTitle: "Adoption Agent Login | ILovePets",
    badge: "Adoption Agent Portal",
    heading: "Agent Sign In",
    subtitle: "Coordinate pet adoptions, listings, and rescue placements.",
    buttonLabel: "Sign In to Agent Portal",
    Icon: Briefcase,
  },
  delivery: {
    pageTitle: "Delivery Partner Login | ILovePets",
    badge: "Delivery Fleet Portal",
    heading: "Delivery Partner Sign In",
    subtitle: "View assigned deliveries, pickups, and live route updates.",
    buttonLabel: "Sign In to Delivery Portal",
    Icon: Truck,
  },
  admin: {
    pageTitle: "Admin Login | ILovePets",
    badge: "Admin Console",
    heading: "Administrator Sign In",
    subtitle: "Sign in to the ILovePets administration and operations console.",
    buttonLabel: "Sign In to Admin Console",
    Icon: Shield,
  },
};

const Login: React.FC<LoginProps> = ({ role = "user" }) => {
  const cfg = ROLE_CONFIG[role];
  const RoleIcon = cfg.Icon;
  const [searchParams] = useSearchParams();

  const [phone, setPhone] = useState("");
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(() =>
    searchParams.get("expired") === "1" ? "Your session has expired. Please sign in again." : ""
  );
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (searchParams.get("expired") === "1") {
      setError("Your session has expired. Please sign in again.");
    }
  }, [searchParams]);

  const redirectAfterLogin = searchParams.get("redirect");
  const safeRedirect =
    redirectAfterLogin && redirectAfterLogin.startsWith("/") && !redirectAfterLogin.startsWith("//")
      ? redirectAfterLogin
      : null;

  // If session is already active for this role, go straight to its dashboard (or requested redirect)
  if (isRoleSessionActive(role)) {
    return <Navigate to={safeRedirect || ROLE_SESSION_META[role].dashboardPath} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (role === "user") {
        const res = await axios.post("/login", { phone, password });
        if (res.data.success) {
          setSuccess("Login successful! Redirecting...");
          startRoleSession("user", res.data.user, res.data.token);
          setTimeout(() => {
            window.location.href = safeRedirect || "/";
          }, 900);
        } else {
          setError(res.data.error || "Login failed");
        }
      } else if (role === "vet") {
        const res = await axios.post("/auth/vet/login", { phone });
        if (res.data.success) {
          setSuccess("Vet authorization successful! Redirecting...");
          startRoleSession("vet", res.data.vet, res.data.token);
          setTimeout(() => {
            window.location.href = "/vet/dashboard";
          }, 1000);
        } else {
          setError(res.data.message || "Vet login failed");
        }
      } else if (role === "vendor") {
        const res = await axios.post("/vendor-login", { phone });
        if (res.data.success) {
          setSuccess("Vendor authorization successful! Redirecting...");
          startRoleSession("vendor", res.data.vendor, res.data.token);
          setTimeout(() => {
            window.location.href = "/vendor/dashboard";
          }, 1000);
        } else {
          setError(res.data.message || "Vendor login failed");
        }
      } else if (role === "agent") {
        const res = await axios.post("/agent-login", {
          emailOrPhone: emailOrPhone.trim(),
          password,
        });
        if (res.data.success) {
          setSuccess("Agent login successful! Redirecting...");
          startRoleSession("agent", res.data.agent, res.data.token);
          setTimeout(() => {
            window.location.href = "/agent/dashboard";
          }, 1000);
        } else {
          setError(res.data.error || "Agent login failed");
        }
      } else if (role === "delivery") {
        const res = await axios.post("/delivery-login", {
          emailOrPhone: emailOrPhone.trim(),
          password,
        });
        if (res.data.success) {
          setSuccess("Delivery Partner login successful! Redirecting...");
          startRoleSession("delivery", res.data.deliveryPartner, res.data.token);
          setTimeout(() => {
            window.location.href = "/delivery/dashboard";
          }, 1000);
        } else {
          setError(res.data.error || "Delivery Partner login failed");
        }
      } else if (role === "admin") {
        const res = await axios.post("/adminlogin", { email, password });
        if (res.data.message === "Login successful") {
          setSuccess("Admin login successful! Redirecting to panel...");
          startRoleSession("admin", res.data.admin || res.data.user, res.data.token);
          setTimeout(() => {
            window.location.href = "/admin/dashboard";
          }, 1000);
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
        <title>{cfg.pageTitle}</title>
      </Helmet>

      <motion.div
        className="w-full max-w-md z-10"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className="bg-white dark:bg-gray-800 rounded-[12px] shadow-[0_8px_30px_rgba(20,20,20,0.06)] border border-line dark:border-gray-700/30 px-6 py-8 md:px-9 md:py-9">
          <div className="flex justify-center mb-5 lg:hidden">
            <img
              src="/brand/logo.webp"
              alt="ILovePets"
              className="h-12 md:h-14 object-contain"
            />
          </div>

          <div className="flex justify-center mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
              <RoleIcon className="h-3.5 w-3.5" />
              {cfg.badge}
            </span>
          </div>

          <h1 className="text-3xl font-bold font-sora text-center text-osc-slate dark:text-white mb-2">
            {cfg.heading}
          </h1>
          <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6 font-medium">
            {cfg.subtitle}
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-3.5 mb-4 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/20 text-sm"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-3.5 mb-4 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/20 text-sm"
            >
              <CheckCircle className="h-5 w-5 flex-shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {(role === "user" || role === "vet" || role === "vendor") && (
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

            {(role === "agent" || role === "delivery") && (
              <div>
                <label className="block text-sm font-bold text-osc-slate dark:text-gray-300 mb-1.5">
                  Email or Phone Number
                </label>
                <input
                  type="text"
                  placeholder="Enter your email or 10-digit phone"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                />
              </div>
            )}

            {role === "admin" && (
              <div>
                <label className="block text-sm font-bold text-osc-slate dark:text-gray-300 mb-1.5">
                  Admin Email Address
                </label>
                <input
                  type="email"
                  placeholder="amishbuiltbuildings@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
                />
              </div>
            )}

            {(role === "user" || role === "agent" || role === "delivery" || role === "admin") && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-bold text-osc-slate dark:text-gray-300">
                    Password
                  </label>
                  {role === "user" && (
                    <Link
                      to="/forgot-password"
                      className="text-xs text-osc-blue dark:text-blue-400 font-semibold hover:underline"
                    >
                      Forgot password?
                    </Link>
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

            {(role === "vet" || role === "vendor") && (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                * Sign in using your registered {role} mobile number. No password required.
              </p>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 bg-gradient-to-r from-osc-blue to-osc-cyan hover:opacity-95 text-white rounded-lg font-bold shadow-md shadow-blue-500/10 hover:shadow-lg hover:shadow-blue-500/15 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              whileTap={{ scale: 0.98 }}
            >
              {loading ? "Authenticating..." : cfg.buttonLabel}
            </motion.button>
          </form>

          {role === "user" && (
            <p className="mt-7 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
              New here?{" "}
              <Link
                to="/register"
                className="text-osc-blue dark:text-blue-400 font-bold hover:underline"
              >
                Create a user account
              </Link>
            </p>
          )}
        </div>
      </motion.div>
    </AuthLayout>
  );
};

export default Login;
