import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, getToken, workspaceApi } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshWorkspaces = useCallback(async () => {
    try {
      const res = await workspaceApi.list();
      const list = res.workspaces || [];
      setWorkspaces(list);
      setActiveWorkspace((prev) => {
        if (prev && list.some((w) => w._id === prev._id)) {
          return list.find((w) => w._id === prev._id);
        }
        return list[0] || null;
      });
    } catch {
      setWorkspaces([]);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authApi.me();
      setUser(res.user);
      await refreshWorkspaces();
    } catch {
      localStorage.removeItem("neuraldesk-token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshWorkspaces]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const setSession = async (userData, token) => {
    localStorage.setItem("neuraldesk-token", token);
    setUser(userData);
    await refreshWorkspaces();
  };

  const logout = () => {
    localStorage.removeItem("neuraldesk-token");
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspace(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        workspaces,
        activeWorkspace,
        setActiveWorkspace,
        refreshWorkspaces,
        setSession,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
