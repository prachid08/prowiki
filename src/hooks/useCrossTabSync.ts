import { useEffect, useRef, useCallback } from 'react';

const CHANNEL_NAME = 'session-timeout-sync';

export type CrossTabMessageType = 'ACTIVITY' | 'STAY_LOGGED_IN' | 'LOGOUT';

export interface CrossTabMessage {
  type: CrossTabMessageType;
  timestamp: number;
}

interface UseCrossTabSyncReturn {
  broadcast: (type: CrossTabMessageType) => void;
}

export function useCrossTabSync(
  onMessage: (message: CrossTabMessage) => void,
  enabled: boolean = true
): UseCrossTabSyncReturn {
  const channelRef = useRef<BroadcastChannel | null>(null);
  const onMessageRef = useRef(onMessage);

  // Keep callback ref updated
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  // Set up BroadcastChannel or localStorage fallback
  useEffect(() => {
    if (!enabled) return;

    const handleMessage = (message: CrossTabMessage) => {
      onMessageRef.current(message);
    };

    // Check for BroadcastChannel support
    const hasBroadcastChannel = typeof BroadcastChannel !== 'undefined';

    if (hasBroadcastChannel) {
      // Use BroadcastChannel (modern browsers)
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = channel;

      channel.onmessage = (event: MessageEvent<CrossTabMessage>) => {
        handleMessage(event.data);
      };

      return () => {
        channel.close();
        channelRef.current = null;
      };
    } else {
      // Fallback to localStorage events for older browsers
      const handleStorageEvent = (event: StorageEvent) => {
        if (event.key === CHANNEL_NAME && event.newValue) {
          try {
            const message: CrossTabMessage = JSON.parse(event.newValue);
            handleMessage(message);
          } catch (e) {
            console.error('Failed to parse cross-tab message:', e);
          }
        }
      };

      window.addEventListener('storage', handleStorageEvent);

      return () => {
        window.removeEventListener('storage', handleStorageEvent);
      };
    }
  }, [enabled]);

  const broadcast = useCallback((type: CrossTabMessageType) => {
    if (!enabled) return;

    const message: CrossTabMessage = {
      type,
      timestamp: Date.now(),
    };

    const hasBroadcastChannel = typeof BroadcastChannel !== 'undefined';

    // Use BroadcastChannel if available
    if (channelRef.current) {
      channelRef.current.postMessage(message);
    } else if (hasBroadcastChannel) {
      // Channel might not be initialized yet, create temporary one
      const tempChannel = new BroadcastChannel(CHANNEL_NAME);
      tempChannel.postMessage(message);
      tempChannel.close();
    } else {
      // Fallback: use localStorage to trigger storage event in other tabs
      try {
        localStorage.setItem(CHANNEL_NAME, JSON.stringify(message));
        // Remove immediately - the storage event fires on set
        localStorage.removeItem(CHANNEL_NAME);
      } catch (e) {
        console.error('Failed to broadcast cross-tab message:', e);
      }
    }
  }, [enabled]);

  return { broadcast };
}
