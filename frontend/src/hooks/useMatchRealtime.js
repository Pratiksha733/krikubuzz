import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/apiClient';

const WS_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /^http/,
  'ws'
);

export function useMatchRealtime(matchId, onChatMessage, onBallUpdate, lastSeq = 0) {
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const onChatRef = useRef(onChatMessage);
  const onBallRef = useRef(onBallUpdate);
  const lastSeqRef = useRef(lastSeq);
  onChatRef.current = onChatMessage;
  onBallRef.current = onBallUpdate;
  lastSeqRef.current = lastSeq;

  useEffect(() => {
    if (!matchId) return undefined;

    let ws;
    let reconnectTimer;
    let isUnmounted = false;

    const catchUpMissedBalls = async () => {
      if (!onBallRef.current) return;
      try {
        const data = await apiRequest(
          `/api/matches/${encodeURIComponent(matchId)}/balls?since=${lastSeqRef.current}`
        );
        if (Array.isArray(data?.balls) && data.balls.length > 0) {
          for (const ball of data.balls) {
            onBallRef.current({ ball, match: null });
          }
        }
      } catch {
        // Ignore catch-up errors if match is not yet in DB
      }
    };

    const connect = () => {
      if (isUnmounted) return;
      setConnectionStatus('connecting');
      ws = new WebSocket(`${WS_BASE_URL}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`);

      ws.onopen = () => {
        if (isUnmounted) return;
        setConnectionStatus('connected');
        catchUpMissedBalls();
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.event === 'chat_message' && onChatRef.current) {
            onChatRef.current(data.payload);
          } else if (data.event === 'ball_update' && onBallRef.current) {
            onBallRef.current(data.payload);
          }
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (isUnmounted) return;
        setConnectionStatus('disconnected');
        reconnectTimer = setTimeout(connect, 2500);
      };

      ws.onerror = () => {
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      };
    };

    connect();

    return () => {
      isUnmounted = true;
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [matchId]);

  return {
    matchId,
    connectionStatus,
    isRealtimeEnabled: connectionStatus === 'connected',
  };
}
