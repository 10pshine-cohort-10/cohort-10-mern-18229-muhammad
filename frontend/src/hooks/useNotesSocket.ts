import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

/**
 * Subscribes to real-time note events for the logged-in user and calls
 * `onChange` whenever a note is created, updated, deleted or imported
 * (e.g. from another browser tab or device).
 */
export const useNotesSocket = (token: string | null, onChange: () => void): void => {
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!token) {
      return undefined;
    }
    const socket = io({ auth: { token }, transports: ['websocket', 'polling'] });
    const handler = (): void => onChangeRef.current();
    const events = ['note:created', 'note:updated', 'note:deleted', 'notes:imported'] as const;
    events.forEach((event) => socket.on(event, handler));

    return () => {
      events.forEach((event) => socket.off(event, handler));
      socket.disconnect();
    };
  }, [token]);
};
