'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthProvider';
import type { WSClientMessage, WSServerMessage } from '@/lib/ws-protocol';

type Listener = (msg: WSServerMessage) => void;

interface ChatAPI {
  connected: boolean;
  send: (msg: WSClientMessage) => boolean;
  subscribe: (fn: Listener) => () => void;
}

const ChatCtx = createContext<ChatAPI>({
  connected: false,
  send: () => false,
  subscribe: () => () => {},
});

// Keeps a single WebSocket open for the logged-in user. Reconnects on close
// with exponential backoff capped at 8s. All UI surfaces use `subscribe` to
// react to incoming events and `send` to talk to the server.
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const listenersRef = useRef<Set<Listener>>(new Set());
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backoffRef = useRef(500);
  const shouldRunRef = useRef(false);

  const subscribe = useCallback((fn: Listener) => {
    listenersRef.current.add(fn);
    return () => { listenersRef.current.delete(fn); };
  }, []);

  const send = useCallback((msg: WSClientMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(msg));
    return true;
  }, []);

  const cleanup = useCallback(() => {
    if (reconnectRef.current) {
      clearTimeout(reconnectRef.current);
      reconnectRef.current = null;
    }
    if (wsRef.current) {
      // detach handlers so cleanup doesn't trigger reconnect
      wsRef.current.onclose = null;
      wsRef.current.onerror = null;
      try { wsRef.current.close(); } catch { /* ignore */ }
      wsRef.current = null;
    }
    setConnected(false);
  }, []);

  const connect = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (!shouldRunRef.current) return;
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      backoffRef.current = 500;
      setConnected(true);
    };

    ws.onmessage = (e) => {
      let payload: WSServerMessage;
      try { payload = JSON.parse(e.data); } catch { return; }
      for (const fn of listenersRef.current) {
        try { fn(payload); } catch (err) { console.error('[chat] listener', err); }
      }
    };

    ws.onerror = () => { /* onclose will handle reconnect */ };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (!shouldRunRef.current) return;
      const delay = Math.min(backoffRef.current, 8000);
      backoffRef.current = Math.min(backoffRef.current * 2, 8000);
      reconnectRef.current = setTimeout(connect, delay);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      shouldRunRef.current = false;
      cleanup();
      return;
    }
    shouldRunRef.current = true;
    connect();
    return () => {
      shouldRunRef.current = false;
      cleanup();
    };
  }, [user, connect, cleanup]);

  return (
    <ChatCtx.Provider value={{ connected, send, subscribe }}>
      {children}
    </ChatCtx.Provider>
  );
}

export function useChat() {
  return useContext(ChatCtx);
}
