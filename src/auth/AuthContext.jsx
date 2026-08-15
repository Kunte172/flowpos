import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiFetch, refreshAccessToken, setAccessToken } from "../api/client";
import { hasPermission, permissionsForRole } from "./permissions";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    refreshAccessToken()
      .then((data) => active && setUser(data.user))
      .catch(() => active && setUser(null))
      .finally(() => active && setInitializing(false));
    return () => { active = false; };
  }, []);

  const authenticate = useCallback(async (path, payload) => {
    const data = await apiFetch(path, {
      method: "POST",
      body: JSON.stringify(payload),
    }, false);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback((payload) => authenticate("/api/auth/login", payload), [authenticate]);
  const register = useCallback((payload) => authenticate("/api/auth/register", payload), [authenticate]);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" }, false);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const logoutAll = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout-all", { method: "POST" }, false);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const permissions = useMemo(() => permissionsForRole(user?.role), [user?.role]);
  const can = useCallback((permission) => hasPermission(user?.role, permission), [user?.role]);
  const value = useMemo(
    () => ({ user, initializing, permissions, can, login, register, logout, logoutAll }),
    [user, initializing, permissions, can, login, register, logout, logoutAll],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth phải được đặt bên trong AuthProvider");
  return value;
}
