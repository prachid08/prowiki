import { useState, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '@/config/api';

export interface SessionSettings {
  timeoutMinutes: number;
  warningSeconds: number;
}

interface UseSessionSettingsReturn {
  settings: SessionSettings | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  updateSettings: (settings: SessionSettings) => Promise<boolean>;
}

// Default values used when API fails or during initial load
const DEFAULT_SETTINGS: SessionSettings = {
  timeoutMinutes: 30,
  warningSeconds: 60
};

export function useSessionSettings(): UseSessionSettingsReturn {
  const [settings, setSettings] = useState<SessionSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/settings/session-timeout`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch session settings');
      }
      
      const data = await response.json();
      setSettings({
        timeoutMinutes: data.timeout_minutes,
        warningSeconds: data.warning_seconds
      });
    } catch (err) {
      console.error('Failed to fetch session settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch settings');
      // Use defaults on error
      setSettings(DEFAULT_SETTINGS);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (newSettings: SessionSettings): Promise<boolean> => {
    try {
      setError(null);
      const response = await fetch(`${API_BASE_URL}/api/settings/session-timeout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          timeout_minutes: newSettings.timeoutMinutes,
          warning_seconds: newSettings.warningSeconds
        })
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to update settings');
      }
      
      setSettings(newSettings);
      return true;
    } catch (err) {
      console.error('Failed to update session settings:', err);
      setError(err instanceof Error ? err.message : 'Failed to update settings');
      return false;
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return {
    settings,
    isLoading,
    error,
    refetch: fetchSettings,
    updateSettings
  };
}
