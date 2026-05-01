import { useState, useEffect, useRef } from 'react';
import { Session } from '../types';

export function useSSE(url: string) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [connected, setConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setConnected(true);
      console.log('SSE connected');
    };

    eventSource.onerror = (error) => {
      console.error('SSE error:', error);
      setConnected(false);
    };

    eventSource.addEventListener('session_update', (event) => {
      try {
        const data = JSON.parse(event.data);
        setSessions((prev) => {
          const index = prev.findIndex((s) => s.session_id === data.session_id);
          if (index >= 0) {
            const newSessions = [...prev];
            newSessions[index] = data;
            return newSessions;
          }
          return [data, ...prev];
        });
      } catch (error) {
        console.error('Error parsing SSE event:', error);
      }
    });

    return () => {
      eventSource.close();
      eventSourceRef.current = null;
    };
  }, [url]);

  return { sessions, connected };
}
