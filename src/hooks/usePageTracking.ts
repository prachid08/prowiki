import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { API_BASE_URL } from '@/config/api';

// Route path to friendly title mapping
const PAGE_TITLES: Record<string, string> = {
  '/financial2': 'Financials',
  '/kpi': 'KPI Dashboard',
  '/sales': 'Sales',
  '/inventory': 'Inventory',
  '/production': 'Production',
  '/prowiki': 'ProWiki',
  '/ar-ap': 'AR/AP',
};

// Throttle interval in ms (30 seconds per page)
const THROTTLE_MS = 30000;

/**
 * Hook to track page visits for authenticated users.
 * Automatically logs page navigation to the backend.
 */
export function usePageTracking() {
  const location = useLocation();
  const { accounts } = useMsal();
  const lastVisitRef = useRef<Record<string, number>>({});

  useEffect(() => {
    // Only track for authenticated users
    if (accounts.length === 0) return;

    const account = accounts[0];
    const path = location.pathname;
    
    // Only track known pages
    const pageTitle = PAGE_TITLES[path];
    if (!pageTitle) return;

    // Throttle: check if we've logged this page recently
    const now = Date.now();
    const lastVisit = lastVisitRef.current[path] || 0;
    if (now - lastVisit < THROTTLE_MS) return;

    // Update last visit time
    lastVisitRef.current[path] = now;

    // Log the page visit
    const logPageVisit = async () => {
      try {
        await fetch(`${API_BASE_URL}/api/log-page-visit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_id: account.localAccountId || account.homeAccountId,
            user_email: account.username,
            user_name: account.name || null,
            page_path: path,
            page_title: pageTitle,
            user_agent: navigator.userAgent,
          }),
        });
      } catch (error) {
        // Silently fail - don't disrupt user experience
        console.debug('[PageTracking] Failed to log page visit:', error);
      }
    };

    logPageVisit();
  }, [location.pathname, accounts]);
}
