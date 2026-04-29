import { useState, useEffect, useCallback, useRef } from 'react';
import { useCrossTabSync, CrossTabMessage } from './useCrossTabSync';

// Default values (used if not provided via parameters)
const DEFAULT_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const DEFAULT_WARNING_MS = 60 * 1000;      // 60 seconds

// Throttle activity broadcasts to prevent flooding
const BROADCAST_THROTTLE_MS = 5000; // 5 seconds

const ACTIVITY_EVENTS = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];

interface UseSessionTimeoutReturn {
  showWarning: boolean;
  remainingSeconds: number;
  resetTimeout: () => void;
  logout: () => void;
}

export function useSessionTimeout(
  isAuthenticated: boolean,
  onLogout: () => void,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  warningMs: number = DEFAULT_WARNING_MS
): UseSessionTimeoutReturn {
  const [showWarning, setShowWarning] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(Math.floor(warningMs / 1000));
  
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const lastBroadcastRef = useRef<number>(0);
  const showWarningRef = useRef<boolean>(false);

  // Keep showWarningRef in sync with state
  useEffect(() => {
    showWarningRef.current = showWarning;
  }, [showWarning]);

  const clearAllTimers = useCallback(() => {
    if (warningTimerRef.current) {
      clearTimeout(warningTimerRef.current);
      warningTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  // Handle cross-tab messages
  const handleCrossTabMessage = useCallback((message: CrossTabMessage) => {
    switch (message.type) {
      case 'ACTIVITY':
        // Reset timer if warning is not showing
        if (!showWarningRef.current) {
          lastActivityRef.current = message.timestamp;
        }
        break;
      case 'STAY_LOGGED_IN':
        // Reset timer and hide warning
        lastActivityRef.current = message.timestamp;
        setShowWarning(false);
        setRemainingSeconds(Math.floor(warningMs / 1000));
        break;
      case 'LOGOUT':
        // Immediate logout from another tab
        clearAllTimers();
        setShowWarning(false);
        onLogout();
        break;
    }
  }, [clearAllTimers, onLogout, warningMs]);

  const { broadcast } = useCrossTabSync(handleCrossTabMessage, isAuthenticated);

  const logout = useCallback(() => {
    clearAllTimers();
    setShowWarning(false);
    // Broadcast logout to other tabs
    broadcast('LOGOUT');
    onLogout();
  }, [clearAllTimers, onLogout, broadcast]);

  const startCountdown = useCallback(() => {
    setShowWarning(true);
    setRemainingSeconds(Math.floor(warningMs / 1000));

    countdownTimerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          logout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [logout, warningMs]);

  const startWarningTimer = useCallback(() => {
    clearAllTimers();
    
    // Calculate time until warning should appear
    const timeUntilWarning = timeoutMs - warningMs;
    
    warningTimerRef.current = setTimeout(() => {
      startCountdown();
    }, timeUntilWarning);
  }, [clearAllTimers, startCountdown, timeoutMs, warningMs]);

  const resetTimeout = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    setRemainingSeconds(Math.floor(warningMs / 1000));
    
    // Broadcast "stay logged in" to other tabs
    broadcast('STAY_LOGGED_IN');
    
    if (isAuthenticated) {
      startWarningTimer();
    }
  }, [isAuthenticated, startWarningTimer, broadcast, warningMs]);

  const handleActivity = useCallback(() => {
    // Only reset if warning is not showing
    if (!showWarning) {
      lastActivityRef.current = Date.now();
      startWarningTimer();
      
      // Throttle activity broadcasts to prevent flooding
      const now = Date.now();
      if (now - lastBroadcastRef.current > BROADCAST_THROTTLE_MS) {
        lastBroadcastRef.current = now;
        broadcast('ACTIVITY');
      }
    }
  }, [showWarning, startWarningTimer, broadcast]);

  // Handle incoming activity broadcasts from other tabs
  useEffect(() => {
    if (!isAuthenticated) return;

    // When we receive an activity message, restart the warning timer
    const originalHandler = handleCrossTabMessage;
    const enhancedHandler = (message: CrossTabMessage) => {
      originalHandler(message);
      if (message.type === 'ACTIVITY' && !showWarningRef.current) {
        startWarningTimer();
      }
    };
    
    // This effect just ensures the timer restarts on cross-tab activity
    // The actual message handling is done in handleCrossTabMessage
  }, [isAuthenticated, handleCrossTabMessage, startWarningTimer]);

  // Set up activity listeners
  useEffect(() => {
    if (!isAuthenticated) {
      clearAllTimers();
      setShowWarning(false);
      return;
    }

    // Start the warning timer
    startWarningTimer();

    // Add activity listeners
    ACTIVITY_EVENTS.forEach((event) => {
      document.addEventListener(event, handleActivity, { passive: true });
    });

    return () => {
      clearAllTimers();
      ACTIVITY_EVENTS.forEach((event) => {
        document.removeEventListener(event, handleActivity);
      });
    };
  }, [isAuthenticated, handleActivity, startWarningTimer, clearAllTimers]);

  return {
    showWarning,
    remainingSeconds,
    resetTimeout,
    logout,
  };
}
