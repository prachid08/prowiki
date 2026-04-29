import { ReactNode } from 'react';
import { useIsAuthenticated } from '@azure/msal-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSessionTimeout } from '@/hooks/useSessionTimeout';
import { useSessionSettings } from '@/hooks/useSessionSettings';
import { SessionTimeoutWarning } from './SessionTimeoutWarning';

interface SessionTimeoutProviderProps {
  children: ReactNode;
}

export function SessionTimeoutProvider({ children }: SessionTimeoutProviderProps) {
  const isAuthenticated = useIsAuthenticated();
  const { logout } = useAuth();
  const { settings } = useSessionSettings();

  // Convert settings to milliseconds, with defaults
  const timeoutMs = (settings?.timeoutMinutes ?? 30) * 60 * 1000;
  const warningMs = (settings?.warningSeconds ?? 60) * 1000;

  const {
    showWarning,
    remainingSeconds,
    resetTimeout,
    logout: handleTimeout,
  } = useSessionTimeout(isAuthenticated, logout, timeoutMs, warningMs);

  return (
    <>
      {children}
      <SessionTimeoutWarning
        open={showWarning}
        remainingSeconds={remainingSeconds}
        onStayLoggedIn={resetTimeout}
        onLogout={handleTimeout}
      />
    </>
  );
}
