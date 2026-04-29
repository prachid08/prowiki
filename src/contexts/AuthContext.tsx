import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { AccountInfo, InteractionStatus } from "@azure/msal-browser";
import { AUTH_BYPASS } from "@/config/authBypass";
import { loginRequest } from "@/config/msalConfig";

interface AuthContextType {
  user: AccountInfo | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock user for bypass mode
const MOCK_USER: AccountInfo = {
  homeAccountId: "bypass-user",
  localAccountId: "bypass-user",
  environment: "login.microsoftonline.com",
  tenantId: "bypass",
  username: "dev@local",
  name: "Dev User",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  if (AUTH_BYPASS) {
    return <BypassAuthProvider>{children}</BypassAuthProvider>;
  }
  return <MsalAuthProvider>{children}</MsalAuthProvider>;
}

function BypassAuthProvider({ children }: { children: React.ReactNode }) {
  const login = useCallback(async () => {
    console.info("[AUTH] Bypass mode — login is a no-op");
  }, []);

  const logout = useCallback(async () => {
    console.info("[AUTH] Bypass mode — logout is a no-op");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: MOCK_USER,
        isAuthenticated: true,
        isLoading: false,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function MsalAuthProvider({ children }: { children: React.ReactNode }) {
  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const [user, setUser] = useState<AccountInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (inProgress === InteractionStatus.None) {
      if (accounts.length > 0) {
        setUser(accounts[0]);
      } else {
        setUser(null);
      }
      setIsLoading(false);
    }
  }, [accounts, inProgress]);

  const login = useCallback(async () => {
    try {
      await instance.loginRedirect(loginRequest);
    } catch (error) {
      console.error("Login failed:", error);
      throw error;
    }
  }, [instance]);

  const logout = useCallback(async () => {
    try {
      await instance.logoutRedirect({
        postLogoutRedirectUri: "/login",
      });
    } catch (error) {
      console.error("Logout failed:", error);
      throw error;
    }
  }, [instance]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
