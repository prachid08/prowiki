import { usePageTracking } from '@/hooks/usePageTracking';

/**
 * Provider component that enables page visit tracking.
 * Must be placed inside BrowserRouter and MsalProvider.
 */
export function PageTrackingProvider({ children }: { children: React.ReactNode }) {
  usePageTracking();
  return <>{children}</>;
}
