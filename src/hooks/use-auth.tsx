import { createContext, useContext, useState, useEffect } from "react";
import type { ReactNode } from "react";

interface AuthContextValue {
  isAdmin: boolean;
  setIsAdmin: (value: boolean) => void;
  checkAdminPassword: (password: string) => boolean;
}

const ADMIN_PASSWORD = "admin2025"; // Change this to your desired password

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check if admin is already authenticated in sessionStorage
    const adminAuth = sessionStorage.getItem("adminAuth");
    if (adminAuth === "true") {
      setIsAdmin(true);
    }
  }, []);

  const checkAdminPassword = (password: string) => {
    const isCorrect = password === ADMIN_PASSWORD;
    if (isCorrect) {
      setIsAdmin(true);
      sessionStorage.setItem("adminAuth", "true");
    }
    return isCorrect;
  };

  return (
    <AuthContext.Provider value={{ isAdmin, setIsAdmin, checkAdminPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
