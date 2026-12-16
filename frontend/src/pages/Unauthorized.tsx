import React from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import { ShieldAlert, Home, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Unauthorized: React.FC = () => {
  const navigate = useNavigate();
  const { getDashboardRoute } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-tr from-white via-blue-50/30 to-sky-100/20 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20 px-4 py-8 relative font-sans">
      <Helmet>
        <title>403 Access Denied | ILovePets</title>
      </Helmet>

      <motion.div
        className="w-full max-w-md text-center z-10"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl rounded-xl shadow-[0_12px_40px_0_rgba(237,0,39,0.06)] border border-white/40 dark:border-gray-700/30 px-6 py-10 md:px-8 md:py-12">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-red-100 dark:bg-red-950/40 text-red-500 flex items-center justify-center shadow-inner">
              <ShieldAlert className="w-10 h-10" />
            </div>
          </div>

          <h1 className="text-4xl font-bold font-sora text-osc-slate dark:text-white mb-2">
            403
          </h1>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-3">
            Access Restricted
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-8 max-w-xs mx-auto">
            You do not have permission to view this page. Please make sure you are logged in with the correct role.
          </p>

          <div className="flex flex-col gap-3">
            <motion.button
              onClick={() => navigate(getDashboardRoute())}
              className="w-full py-3.5 bg-gradient-to-r from-osc-blue to-osc-cyan hover:opacity-95 text-white rounded-lg font-bold shadow-md shadow-blue-500/10 hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
              whileTap={{ scale: 0.98 }}
            >
              <Home className="h-4 w-4" /> Go to My Dashboard
            </motion.button>

            <button
              onClick={() => navigate(-1)}
              className="w-full py-3.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg font-bold transition-all duration-200 flex items-center justify-center gap-2 text-sm"
            >
              <ArrowLeft className="h-4 w-4" /> Go Back
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Unauthorized;
