import React, { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  clearRoleSession,
  getRemainingSessionMs,
  isRoleSessionActive,
  ROLE_SESSION_META,
  type SessionRole,
} from "@/lib/session";
import { toast } from "@/hooks/use-toast";

/**
 * Protects a role-specific dashboard/page.
 * - If the role session is missing or expired, clears it and redirects to that role's login page.
 * - While mounted, runs an automatic expiry timer so when the session finishes, the user is logged out immediately.
 */
export const RoleSessionGuard: React.FC<{
  role: SessionRole;
  children: React.ReactNode;
}> = ({ role, children }) => {
  const navigate = useNavigate();
  const meta = ROLE_SESSION_META[role];
  const [active, setActive] = useState<boolean>(() => isRoleSessionActive(role));

  useEffect(() => {
    const checkAndSchedule = () => {
      const remaining = getRemainingSessionMs(role);
      if (remaining <= 0) {
        clearRoleSession(role);
        setActive(false);
        toast({
          title: "Session Expired",
          description: "Your session has ended. Please sign in again.",
          variant: "destructive",
        });
        navigate(`${meta.loginPath}?expired=1`, { replace: true });
        return null;
      }
      return window.setTimeout(() => {
        clearRoleSession(role);
        setActive(false);
        toast({
          title: "Session Expired",
          description: "Your session has ended. Please sign in again.",
          variant: "destructive",
        });
        navigate(`${meta.loginPath}?expired=1`, { replace: true });
      }, Math.min(remaining, 2147483647));
    };

    if (!isRoleSessionActive(role)) {
      setActive(false);
      return;
    }

    const timerId = checkAndSchedule();
    const intervalId = window.setInterval(() => {
      if (!isRoleSessionActive(role)) {
        clearRoleSession(role);
        setActive(false);
        toast({
          title: "Session Expired",
          description: "Your session has ended. Please sign in again.",
          variant: "destructive",
        });
        navigate(`${meta.loginPath}?expired=1`, { replace: true });
      }
    }, 15000);

    return () => {
      if (timerId) window.clearTimeout(timerId);
      window.clearInterval(intervalId);
    };
  }, [role, meta.loginPath, navigate]);

  if (!active) {
    return <Navigate to={meta.loginPath} replace />;
  }

  return <>{children}</>;
};

/**
 * Smart portal entry route (e.g. /admin, /vet, /vendor, /agent, /delivery).
 * - If the role's session is active -> opens that role's dashboard.
 * - If not logged in or session expired -> opens that role's dedicated login page.
 */
export const PortalEntryRedirect: React.FC<{ role: SessionRole }> = ({ role }) => {
  const meta = ROLE_SESSION_META[role];
  const active = isRoleSessionActive(role);
  return <Navigate to={active ? meta.dashboardPath : meta.loginPath} replace />;
};
