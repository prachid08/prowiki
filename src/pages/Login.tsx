import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginRequest } from "@/config/msalConfig";
import { msalConfig } from "@/config/msalConfig";
import { Loader2 } from "lucide-react";

const ATOM_SIZE = 96; // w-24 = 96px

export default function Login() {
  const { instance, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const navigate = useNavigate();
  
  // Bouncing atom animation state
  const [position, setPosition] = useState({ x: 100, y: 100 });
  const velocityRef = useRef({ dx: 2, dy: 2 });

  useEffect(() => {
    if (isAuthenticated && inProgress === InteractionStatus.None) {
      navigate("/financial2", { replace: true });
    }
  }, [isAuthenticated, inProgress, navigate]);

  // Bouncing animation
  useEffect(() => {
    let animationId: number;
    
    const animate = () => {
      setPosition(prev => {
        let newX = prev.x + velocityRef.current.dx;
        let newY = prev.y + velocityRef.current.dy;
        
        // Bounce off edges
        if (newX <= 0 || newX >= window.innerWidth - ATOM_SIZE) {
          velocityRef.current.dx *= -1;
          newX = Math.max(0, Math.min(newX, window.innerWidth - ATOM_SIZE));
        }
        if (newY <= 0 || newY >= window.innerHeight - ATOM_SIZE) {
          velocityRef.current.dy *= -1;
          newY = Math.max(0, Math.min(newY, window.innerHeight - ATOM_SIZE));
        }
        
        return { x: newX, y: newY };
      });
      animationId = requestAnimationFrame(animate);
    };
    
    animationId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationId);
  }, []);

  const handleLogin = async () => {
    try {
      const currentOrigin = window.location.origin;
      const currentUrl = window.location.href;
      console.info('[AUTH-DEBUG] Starting login from:', currentUrl, 'redirectUri:', msalConfig.auth.redirectUri);

      await instance.loginRedirect({
        ...loginRequest,
        redirectStartPage: currentUrl,
        redirectUri: `${currentOrigin}/auth/callback`,
      });
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const isLoggingIn = inProgress !== InteractionStatus.None;

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-white via-[#71c2ff]/10 to-[#71c2ff]/20">
      {/* Bouncing atom - passes behind card */}
      <img 
        src="/atom-logo.png"
        alt=""
        className="absolute w-24 h-24 opacity-50 pointer-events-none"
        style={{ 
          left: position.x, 
          top: position.y,
          zIndex: 0 
        }}
      />
      
      <Card className="w-full max-w-md mx-4 shadow-lg border-blue-200 relative z-10">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <img 
              src="/proactive-logo.png" 
              alt="ProActive Solutions USA, LLC" 
              className="h-16 w-auto"
            />
          </div>
          <CardTitle className="text-2xl font-bold text-[#005596]">
            Welcome to ProAI
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full bg-[#005596] hover:bg-[#004477] text-white py-6 text-lg"
          >
            {isLoggingIn ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <svg
                  className="mr-2 h-5 w-5"
                  viewBox="0 0 21 21"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                  <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                  <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                  <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                </svg>
                Sign in with Microsoft
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
