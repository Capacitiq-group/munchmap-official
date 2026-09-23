import { createContext, useContext, useState, ReactNode } from "react";
import * as api from "@/api/admin";
import { AdminUser } from "@/types";
import { getAdminToken, setAdminToken, clearAdminToken } from "@/lib/api-client";

const USER_KEY = "munchmap_admin_user";

type AuthContextType = {
  user: AdminUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminUser | null>(() => {
    const stored = localStorage.getItem(USER_KEY);
    return stored && getAdminToken() ? JSON.parse(stored) : null;
  });

  const login = async (email: string, password: string) => {
    const data = await api.login(email, password);
    if (!data.user.isAdmin) {
      throw new Error("This account doesn't have admin access.");
    }
    setAdminToken(data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  };

  const logout = () => {
    clearAdminToken();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
