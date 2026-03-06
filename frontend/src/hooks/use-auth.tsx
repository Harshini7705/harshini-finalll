import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi, getToken, removeToken } from "@/lib/api";

export type UserRole = "citizen" | "authority" | "admin";

type User = {
  _id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  location?: string;
  department?: any;
};

type AuthContextValue = {
  isAuthenticated: boolean;
  user: User | null;
  role: UserRole | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
    phone?: string;
    location?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  /** Admin only: switch to an authority user's session (impersonate) */
  impersonate: (userId: string) => Promise<void>;
  loading: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user on mount if token exists
  useEffect(() => {
    const loadUser = async () => {
      if (!getToken()) {
        setIsAuthenticated(false);
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const currentUser = await authApi.getCurrentUser();
        setUser(currentUser);
        setIsAuthenticated(true);
      } catch {
        // Token invalid or expired
        removeToken();
        setIsAuthenticated(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    setUser(response.user);
    setIsAuthenticated(true);
  };

  const register = async (data: {
    email: string;
    password: string;
    name: string;
    role?: UserRole;
    phone?: string;
    location?: string;
  }) => {
    const response = await authApi.register(data);
    setUser(response.user);
    setIsAuthenticated(true);
  };

  const logout = () => {
    authApi.logout();
    setIsAuthenticated(false);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const currentUser = await authApi.getCurrentUser();
      setUser(currentUser);
    } catch {
      setIsAuthenticated(false);
      setUser(null);
    }
  };

  const impersonate = async (userId: string) => {
    const response = await authApi.impersonate(userId);
    setUser(response.user);
    setIsAuthenticated(true);
  };

  const role = user?.role || null;

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, role, login, register, logout, refreshUser, impersonate, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

