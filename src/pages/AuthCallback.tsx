import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMsal } from "@azure/msal-react";
import { Loader2 } from "lucide-react";
import { API_BASE_URL } from "@/config/api";

export default function AuthCallback() {
  const { instance } = useMsal();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.info('[AUTH-DEBUG] Auth callback reached on:', window.location.href);

    // handleRedirectPromise is already called in main.tsx before app renders
    // Just check for accounts and navigate accordingly
    const accounts = instance.getAllAccounts();
    if (accounts.length > 0) {
      const account = accounts[0];
      instance.setActiveAccount(account);
      console.info('[AUTH-DEBUG] Auth callback account resolved for:', account.username);
      
      // Fallback login logging in case main.tsx logging fails
      // Uses best-effort, non-blocking approach with deduplication handled by backend
      fetch(`${API_BASE_URL}/api/log-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: account.localAccountId || account.homeAccountId || 'unknown',
          user_email: account.username || 'unknown',
          user_name: account.name || null,
          user_agent: navigator.userAgent,
          is_session_resume: false  // Redirect callback = treat as fresh login
        })
      }).then(response => {
        if (response.ok) {
          console.info('[LOGIN-AUDIT] Fallback login event logged from AuthCallback');
        }
}).catch((error) => {
        console.error('[LOGIN-AUDIT] Fallback login logging failed:', error);
      });
      
      navigate("/financial2", { replace: true });
    } else {
      // No accounts = redirect wasn't successful or user not authenticated
      console.warn('[AUTH-DEBUG] Auth callback found no accounts on:', window.location.origin);
      setError("Authentication failed. Please try again.");
      setTimeout(() => navigate("/login", { replace: true }), 2000);
    }
  }, [instance, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-[#71c2ff]/10 to-[#71c2ff]/20">
        <div className="text-center text-red-600">
          <p>{error}</p>
          <p className="text-sm text-gray-500 mt-2">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-[#71c2ff]/10 to-[#71c2ff]/20">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-[#005596]" />
        <p className="text-lg text-gray-600">Completing sign in...</p>
      </div>
    </div>
  );
}
