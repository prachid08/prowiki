import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/config/api";
import { AUTH_BYPASS } from "@/config/authBypass";

interface AdminCheckResult {
  isAdmin: boolean;
  isGlobalAdmin: boolean;
  role: string | null;
  isLoading: boolean;
  error: string | null;
}

// Session cache to avoid repeated API calls
let cachedResult: { email: string; data: Omit<AdminCheckResult, 'isLoading' | 'error'> } | null = null;

export function useAdminCheck(): AdminCheckResult {
  const { user, isAuthenticated } = useAuth();
  const [isAdmin, setIsAdmin] = useState(AUTH_BYPASS);
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(AUTH_BYPASS);
  const [role, setRole] = useState<string | null>(AUTH_BYPASS ? 'global_admin' : null);
  const [isLoading, setIsLoading] = useState(!AUTH_BYPASS);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // When AUTH_BYPASS is enabled, never attempt API calls - admin state is already set
    if (AUTH_BYPASS) {
      return;
    }

    const checkAdminStatus = async () => {

      if (!isAuthenticated || !user?.username) {
        setIsAdmin(false);
        setIsGlobalAdmin(false);
        setRole(null);
        setIsLoading(false);
        return;
      }

      const email = user.username;

      // Check cache first
      if (cachedResult && cachedResult.email === email) {
        setIsAdmin(cachedResult.data.isAdmin);
        setIsGlobalAdmin(cachedResult.data.isGlobalAdmin);
        setRole(cachedResult.data.role);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(
          `${API_BASE_URL}/api/admin/check?email=${encodeURIComponent(email)}`
        );

        if (!response.ok) {
          throw new Error("Failed to check admin status");
        }

        const data = await response.json();
        
        setIsAdmin(data.is_admin);
        setIsGlobalAdmin(data.is_global_admin);
        setRole(data.role);

        // Cache the result
        cachedResult = {
          email,
          data: {
            isAdmin: data.is_admin,
            isGlobalAdmin: data.is_global_admin,
            role: data.role,
          },
        };
      } catch (err) {
        console.error("Admin check failed:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
        setIsAdmin(false);
        setIsGlobalAdmin(false);
        setRole(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAdminStatus();
  }, [isAuthenticated, user?.username]);

  return { isAdmin, isGlobalAdmin, role, isLoading, error };
}

// Clear cache on logout (can be called from logout handler)
export function clearAdminCache() {
  cachedResult = null;
}
