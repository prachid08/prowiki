import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminCheck } from '@/hooks/useAdminCheck';
import { API_BASE_URL } from '@/config/api';
import { AUTH_BYPASS } from '@/config/authBypass';

interface UserRolesResult {
  roles: string[];
  isArUser: boolean;
  isApUser: boolean;
  canEditArNotes: boolean;
  canEditApNotes: boolean;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useUserRoles(): UserRolesResult {
  const { user } = useAuth();
  const { isAdmin, isGlobalAdmin } = useAdminCheck();
  const [roles, setRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRoles = useCallback(async () => {
    if (AUTH_BYPASS) {
      setRoles(['ar_user', 'ap_user']);
      setIsLoading(false);
      return;
    }

    if (!user?.username) {
      setRoles([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch(
        `${API_BASE_URL}/api/user/roles?email=${encodeURIComponent(user.username)}`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch user roles');
      }
      
      const data = await response.json();
      setRoles(data.roles || []);
    } catch (err) {
      console.error('[useUserRoles] Error fetching roles:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.username]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const isArUser = roles.includes('ar_user');
  const isApUser = roles.includes('ap_user');
  
  // Admins can always edit notes
  const canEditArNotes = isArUser || isAdmin || isGlobalAdmin;
  const canEditApNotes = isApUser || isAdmin || isGlobalAdmin;

  return {
    roles,
    isArUser,
    isApUser,
    canEditArNotes,
    canEditApNotes,
    isLoading,
    error,
    refetch: fetchRoles
  };
}
