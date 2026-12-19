export type SessionRole = "user" | "admin" | "vet" | "vendor" | "agent" | "delivery";

interface RoleMeta {
  storageKey: string;
  expiryKey: string;
  loginPath: string;
  dashboardPath: string;
  durationMs: number;
}

const MINUTE = 60 * 1000;

export const ROLE_SESSION_META: Record<SessionRole, RoleMeta> = {
  admin: {
    storageKey: "admin",
    expiryKey: "ilp_session_exp_admin",
    loginPath: "/admin/login",
    dashboardPath: "/admin/dashboard",
    durationMs: 60 * MINUTE, // 1 hour
  },
  vet: {
    storageKey: "vet",
    expiryKey: "ilp_session_exp_vet",
    loginPath: "/vet/login",
    dashboardPath: "/vet/dashboard",
    durationMs: 120 * MINUTE, // 2 hours
  },
  vendor: {
    storageKey: "vendor",
    expiryKey: "ilp_session_exp_vendor",
    loginPath: "/vendor/login",
    dashboardPath: "/vendor/dashboard",
    durationMs: 120 * MINUTE, // 2 hours
  },
  agent: {
    storageKey: "agent",
    expiryKey: "ilp_session_exp_agent",
    loginPath: "/agent/login",
    dashboardPath: "/agent/dashboard",
    durationMs: 120 * MINUTE, // 2 hours
  },
  delivery: {
    storageKey: "delivery",
    expiryKey: "ilp_session_exp_delivery",
    loginPath: "/delivery/login",
    dashboardPath: "/delivery/dashboard",
    durationMs: 120 * MINUTE, // 2 hours
  },
  user: {
    storageKey: "user",
    expiryKey: "ilp_session_exp_user",
    loginPath: "/login",
    dashboardPath: "/",
    durationMs: 240 * MINUTE, // 4 hours
  },
};

export function startRoleSession(role: SessionRole, profile: unknown, token?: string) {
  const meta = ROLE_SESSION_META[role];
  const expiresAt = Date.now() + meta.durationMs;

  if (profile) {
    localStorage.setItem(meta.storageKey, JSON.stringify(profile));
    if (role === "user") {
      localStorage.setItem("osc_user", JSON.stringify(profile));
    }
  }
  localStorage.setItem(meta.expiryKey, String(expiresAt));

  if (token) {
    localStorage.setItem("osc_token", token);
    localStorage.setItem("token", token);
  }
}

export function clearRoleSession(role: SessionRole) {
  const meta = ROLE_SESSION_META[role];
  localStorage.removeItem(meta.storageKey);
  localStorage.removeItem(meta.expiryKey);
  if (role === "user") {
    localStorage.removeItem("osc_user");
  }
  // Clear shared token if no other role session is active
  const anyOtherActive = (Object.keys(ROLE_SESSION_META) as SessionRole[]).some((r) => {
    if (r === role) return false;
    const m = ROLE_SESSION_META[r];
    const exp = Number(localStorage.getItem(m.expiryKey) || 0);
    return Boolean(localStorage.getItem(m.storageKey)) && exp > Date.now();
  });
  if (!anyOtherActive) {
    localStorage.removeItem("osc_token");
    localStorage.removeItem("token");
  }
}

export function getRemainingSessionMs(role: SessionRole): number {
  const meta = ROLE_SESSION_META[role];
  const rawProfile = localStorage.getItem(meta.storageKey);
  if (!rawProfile || rawProfile === "undefined" || rawProfile === "null") {
    return 0;
  }
  const expRaw = localStorage.getItem(meta.expiryKey);
  const expiresAt = expRaw ? Number(expRaw) : 0;
  if (!expiresAt || Number.isNaN(expiresAt)) {
    return 0;
  }
  return Math.max(0, expiresAt - Date.now());
}

export function extendRoleSession(role: SessionRole): number {
  const meta = ROLE_SESSION_META[role];
  const nextExpiry = Date.now() + meta.durationMs;
  localStorage.setItem(meta.expiryKey, String(nextExpiry));
  return nextExpiry;
}

export function isRoleSessionActive(role: SessionRole): boolean {
  const remaining = getRemainingSessionMs(role);
  if (remaining <= 0) {
    // Clean up any stale/expired session keys
    const meta = ROLE_SESSION_META[role];
    if (localStorage.getItem(meta.storageKey) || localStorage.getItem(meta.expiryKey)) {
      clearRoleSession(role);
    }
    return false;
  }
  return true;
}
