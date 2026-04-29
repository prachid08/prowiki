import { useState, useEffect } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { CheckCircle2, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

interface DatabaseHealth {
  status: string;
  message: string;
  details: Record<string, string>;
}

export function DatabaseStatus() {
  const [health, setHealth] = useState<DatabaseHealth | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    try {
      setIsChecking(true);
      setError(null);
      const response = await fetch('/api/financials/health');
      
      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }
      
      const data = await response.json();
      setHealth(data);
    } catch (err) {
      console.error('Database health check failed:', err);
      setError(err instanceof Error ? err.message : 'Health check failed');
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkHealth();
    // Check every 60 seconds
    const interval = setInterval(checkHealth, 60000);
    return () => clearInterval(interval);
  }, []);

  // Auto-hide success notification after 4 seconds
  useEffect(() => {
    if (health?.status === 'healthy') {
      const timer = setTimeout(() => {
        setHealth(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [health?.status]);

  if (isChecking && !health) {
    return null; // Don't show anything during initial load
  }

  if (error) {
    return (
      <Alert variant="destructive" className="fixed top-4 right-4 z-50 w-auto max-w-sm shadow-lg">
        <AlertCircle className="h-3 w-3" />
        <AlertDescription className="flex items-center justify-between text-sm">
          <span>Unable to check database status: {error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={checkHealth}
            disabled={isChecking}
            className="ml-2"
          >
            <RefreshCw className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`} />
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (!health) {
    return null;
  }

  // Show warning if system is degraded (some databases unavailable)
  if (health.status === 'degraded') {
    const availableDbs = Object.entries(health.details)
      .filter(([_, status]) => status.includes('Healthy'))
      .map(([db]) => db);
    
    const unavailableDbs = Object.entries(health.details)
      .filter(([_, status]) => !status.includes('Healthy'))
      .map(([db]) => db);

    return (
      <Alert variant="default" className="fixed top-4 right-4 z-50 w-auto max-w-sm shadow-lg border-amber-500/50 bg-amber-500/10">
        <AlertCircle className="h-3 w-3 text-amber-600" />
        <AlertDescription className="text-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-amber-900 dark:text-amber-100">Partial Data Available</p>
              <p className="text-xs text-amber-800 dark:text-amber-200 mt-1">
                {unavailableDbs.length > 0 && (
                  <>
                    <strong>{unavailableDbs.join(', ')}</strong> unavailable
                  </>
                )}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={checkHealth}
              disabled={isChecking}
              className="ml-2 h-6 w-6 p-0"
            >
              <RefreshCw className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Only show "all systems operational" briefly on initial load, then hide
  if (health.status === 'healthy') {
    return (
      <Alert variant="default" className="fixed top-4 right-4 z-50 w-auto max-w-xs shadow-lg border-green-500/50 bg-green-500/10 animate-in fade-in slide-in-from-top-2 duration-300">
        <CheckCircle2 className="h-3 w-3 text-green-600" />
        <AlertDescription className="text-green-900 dark:text-green-100 text-sm">
          <span className="font-medium">All databases connected</span>
        </AlertDescription>
      </Alert>
    );
  }

  // Error state
  if (health.status === 'error') {
    return (
      <Alert variant="destructive" className="fixed top-4 right-4 z-50 w-auto max-w-sm shadow-lg">
        <XCircle className="h-3 w-3" />
        <AlertDescription className="text-sm">
          <div className="flex items-center justify-between">
            <span>{health.message || 'Database connectivity issue'}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={checkHealth}
              disabled={isChecking}
              className="ml-2"
            >
              <RefreshCw className={`h-3 w-3 ${isChecking ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}
