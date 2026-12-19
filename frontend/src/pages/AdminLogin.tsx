import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { Navigate, useSearchParams } from "react-router-dom";
import axios from "../lib/axios";
import { isRoleSessionActive, startRoleSession } from "@/lib/session";

const AdminLogin: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(() =>
    searchParams.get("expired") === "1" ? "Your admin session has expired. Please sign in again." : ""
  );
  const [success, setSuccess] = useState("");

  if (isRoleSessionActive("admin")) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      
      const result = await axios.post("/adminlogin", { email, password });
      setLoading(false);
      if (result.data.message === "Login successful") {
        setSuccess("Login successful! Redirecting to dashboard...");
        const adminUser = result.data.admin || result.data.user;
        startRoleSession("admin", adminUser, result.data.token);
        setTimeout(() => {
          window.location.href = "/admin/dashboard";
        }, 1000);
      } else {
        setError(result.data.error || "Login failed. Please try again.");
      }
    } catch (err: any) {
      setLoading(false);
      setError(err.response?.data?.error || "Login failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-white via-blue-50/30 to-sky-100/20 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 relative overflow-hidden px-4 font-sans">
      <Helmet>
        <title>Admin Console Login | ILovePets</title>
      </Helmet>
      <motion.div
        className="relative z-10 w-full max-w-lg"
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <motion.div
          className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-xl shadow-[0_12px_40px_0_rgba(237,0,39,0.04)] border border-white/40 dark:border-gray-700/30 px-10 py-12"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex justify-center mb-4">
            <img 
              src="/brand/logo.webp" 
              alt="I Love Pets" 
              className="h-10 md:h-12"
            />
          </div>
          <motion.h2
            className="text-3xl font-bold font-sora text-center text-osc-slate dark:text-white mb-2"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            Welcome Back!
          </motion.h2>
          <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6 font-medium">
            Ready for more admin duties?
          </p>
          {error && (
            <div className="mb-4 text-center text-sm text-red-600 font-bold p-3 bg-red-50 dark:bg-red-950/20 rounded-[12px] border border-red-100 dark:border-red-900/10">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 text-center text-sm text-green-600 font-bold p-3 bg-green-50 dark:bg-green-950/20 rounded-[12px] border border-green-100 dark:border-green-900/10">
              {success}
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <motion.input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            />
            <motion.input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3.5 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            />
            <div className="flex items-center justify-between mt-2">
              <label className="flex items-center gap-2 text-gray-500 dark:text-gray-400 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                  className="rounded border-gray-300 text-osc-blue focus:ring-osc-blue/20"
                />
                Remember me
              </label>
              <a href="#" className="text-osc-blue dark:text-blue-400 text-sm font-bold hover:underline">Forgot Password?</a>
            </div>
            <motion.button
              type="submit"
              className="w-full mt-2 py-3.5 rounded-lg bg-gradient-to-r from-osc-blue to-osc-cyan text-white font-bold hover:opacity-95 shadow-md shadow-blue-500/10 hover:shadow-lg hover:shadow-blue-500/15 transition duration-200 disabled:opacity-50"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              whileHover={{ scale: 1.01 }}
            >
              {loading ? "Logging in..." : "Login"}
            </motion.button>
          </form>
          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400 font-medium">
            New here?{' '}
            <a href="/register" className="text-osc-blue dark:text-blue-400 font-bold hover:underline">
              Sign up for pawsome deals! 🐾
            </a>
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
