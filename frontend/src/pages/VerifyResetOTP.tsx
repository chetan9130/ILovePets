import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import axios from "../lib/axios";
import { ShieldCheck, ArrowLeft, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const VerifyResetOTP: React.FC = () => {
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get("email") || "";
  const [email] = useState(emailParam);

  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [resendCooldown, setResendCooldown] = useState(60);
  const [resendLoading, setResendLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasteData.length > 0) {
      const newOtp = Array(6).fill("");
      for (let i = 0; i < pasteData.length; i++) {
        newOtp[i] = pasteData[i];
      }
      setOtp(newOtp);
      inputRefs.current[Math.min(pasteData.length, 5)]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const fullOtp = otp.join("");
    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post("/api/auth/verify-reset-otp", {
        email,
        otp: fullOtp,
      });

      if (res.data.success) {
        toast.success("OTP verified!");
        setSuccess("OTP verified! Redirecting to new password form...");
        setTimeout(() => {
          navigate(`/reset-password?email=${encodeURIComponent(email)}&otp=${encodeURIComponent(fullOtp)}`);
        }, 1000);
      } else {
        setError(res.data.error || "Verification failed.");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Invalid or expired OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setError("");
    setSuccess("");
    setResendLoading(true);

    try {
      const res = await axios.post("/api/auth/resend-otp", {
        email,
        purpose: "reset",
      });

      if (res.data.success) {
        toast.success("New password reset code sent!");
        setSuccess("A new reset code has been sent to your email.");
        setResendCooldown(60);
        setOtp(Array(6).fill(""));
        inputRefs.current[0]?.focus();
      } else {
        setError(res.data.error || "Failed to resend code.");
      }
    } catch (err: any) {
      setError(err.response?.data?.error || "Error resending code.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-white via-blue-50/30 to-sky-100/20 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 px-4 py-8 relative font-sans">
      <Helmet>
        <title>Verify Reset Code | ILovePets</title>
      </Helmet>

      <motion.div
        className="w-full max-w-md z-10"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl rounded-xl shadow-[0_12px_40px_0_rgba(237,0,39,0.06)] border border-white/40 dark:border-gray-700/30 px-6 py-8 md:px-8 md:py-10">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 text-osc-blue dark:text-blue-400 flex items-center justify-center shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>
          </div>

          <h2 className="text-2xl font-bold font-sora text-center text-osc-slate dark:text-white mb-2">
            Verify Reset Code
          </h2>
          <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6 font-medium">
            Enter the 6-digit code sent to <br />
            <span className="font-semibold text-gray-800 dark:text-gray-200">{email}</span>
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-3.5 mb-5 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/20 text-xs font-semibold"
            >
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-2.5 p-3.5 mb-5 rounded-lg bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 border border-green-100 dark:border-green-900/20 text-xs font-semibold"
            >
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex justify-between gap-2 my-4">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => (inputRefs.current[idx] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-11 h-13 md:w-12 md:h-14 text-center text-xl font-bold rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-osc-blue/40 transition-all duration-200 shadow-sm"
                />
              ))}
            </div>

            <motion.button
              type="submit"
              disabled={loading || otp.join("").length !== 6}
              className="w-full py-3.5 bg-gradient-to-r from-osc-blue to-osc-cyan hover:opacity-95 text-white rounded-lg font-bold shadow-md shadow-blue-500/10 hover:shadow-lg transition-all duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Verifying...
                </>
              ) : (
                "Continue to Reset Password"
              )}
            </motion.button>
          </form>

          <div className="mt-6 flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700/50">
            <button
              onClick={() => navigate("/forgot-password")}
              className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-osc-blue font-semibold transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>

            <button
              type="button"
              onClick={handleResendOTP}
              disabled={resendCooldown > 0 || resendLoading}
              className="text-xs font-bold text-osc-blue dark:text-blue-400 hover:underline disabled:text-gray-400 dark:disabled:text-gray-600 disabled:no-underline flex items-center gap-1"
            >
              {resendLoading && <RefreshCw className="h-3 w-3 animate-spin" />}
              {resendCooldown > 0 ? `Resend code in ${resendCooldown}s` : "Resend Code"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default VerifyResetOTP;
