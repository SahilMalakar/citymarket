// Custom Next.js server that also hosts the WebSocket endpoint at /ws.
// Both the HTTP request handler and the WS server share the same Node
// process, so messages persist to Postgres and broadcast in-memory to
// connected clients.

import { createServer, type IncomingMessage } from 'node:http';
import { parse } from 'node:url';
import next from 'next';
import { WebSocketServer, WebSocket } from 'ws';
import { parseCookieHeader, verifyToken, SESSION_COOKIE } from './lib/auth-pure';
import { query } from './lib/db';
import type { WSClientMessage, WSServerMessage, ChatMessage } from './lib/ws-protocol';

process.title = 'node-citymarket';

const dev = process.env.NODE_ENV !== 'production';
const port = parseInt(process.env.PORT || '3000', 10);
const app = next({ dev });
const handle = app.getRequestHandler();

interface AuthedSocket extends WebSocket {
  userId: string;
  isAlive: boolean;
}

// userId -> Set<AuthedSocket>
const connections = new Map<string, Set<AuthedSocket>>();

// presenceSubs[targetId] = set of userIds who want to be notified when
// targetId comes online or goes offline.
const presenceSubs = new Map<string, Set<string>>();

function isOnline(userId: string): boolean {
  const conns = connections.get(userId);
  return !!conns && conns.size > 0;
}

function broadcastPresence(userId: string, online: boolean) {
  const subs = presenceSubs.get(userId);
  if (!subs) return;
  for (const subscriberId of subs) {
    sendToUser(subscriberId, { type: 'presence', user_id: userId, online });
  }
}

function authUser(req: IncomingMessage): string | null {
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  return verifyToken(token);
}

function send(ws: WebSocket, payload: WSServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(payload));
}

function sendToUser(userId: string, payload: WSServerMessage) {
  const conns = connections.get(userId);
  if (!conns) return;
  const data = JSON.stringify(payload);
  for (const ws of conns) {
    if (ws.readyState === ws.OPEN) ws.send(data);
  }
}

async function handleClientMessage(ws: AuthedSocket, raw: WSClientMessage) {
  const fromUserId = ws.userId;

  switch (raw.type) {
    case 'ping': {
      send(ws, { type: 'pong' });
      return;
    }

    case 'send': {
      const listingId = String(raw.listing_id || '');
      const toUser = String(raw.to_user || '');
      const body = String(raw.body || '').trim();
      if (!listingId || !toUser || !body) {
        send(ws, { type: 'error', error: 'listing_id, to_user, body required' });
        return;
      }
      if (toUser === fromUserId) {
        send(ws, { type: 'error', error: 'cannot message yourself' });
        return;
      }
      // Confirm listing exists (and to_user is real)
      const valid = await query<{ ok: number }>(
        `SELECT 1 AS ok FROM listings l, users u
         WHERE l.id = $1 AND u.id = $2`,
        [listingId, toUser],
      );
      if (valid.rowCount === 0) {
        send(ws, { type: 'error', error: 'unknown listing or user' });
        return;
      }

      const r = await query<ChatMessage>(
        `INSERT INTO messages (listing_id, from_user, to_user, body)
         VALUES ($1, $2, $3, $4)
         RETURNING id, listing_id, from_user, to_user, body, read,
                   created_at::text AS created_at`,
        [listingId, fromUserId, toUser, body],
      );
      const message = r.rows[0];

      const meta = await query<{
        listing_title: string; from_name: string; from_avatar: string | null;
      }>(
        `SELECT l.title AS listing_title, u.name AS from_name, u.avatar_url AS from_avatar
         FROM listings l JOIN users u ON u.id = $2
         WHERE l.id = $1`,
        [listingId, fromUserId],
      );
      const enriched: ChatMessage = { ...message, ...meta.rows[0] };
      const envelope: WSServerMessage = { type: 'message', message: enriched };
      sendToUser(fromUserId, envelope);
      if (toUser !== fromUserId) sendToUser(toUser, envelope);
      return;
    }

    case 'typing': {
      const toUser = String(raw.to_user || '');
      const listingId = String(raw.listing_id || '');
      if (!toUser || !listingId) return;
      sendToUser(toUser, { type: 'typing', from_user: fromUserId, listing_id: listingId });
      return;
    }

    case 'read': {
      const listingId = String(raw.listing_id || '');
      const otherUser = String(raw.other_user || '');
      if (!listingId || !otherUser) return;
      await query(
        `UPDATE messages SET read = true
         WHERE listing_id = $1 AND from_user = $2 AND to_user = $3 AND read = false`,
        [listingId, otherUser, fromUserId],
      );
      sendToUser(otherUser, { type: 'read', listing_id: listingId, by_user: fromUserId });
      return;
    }

    case 'subscribe_presence': {
      const targetId = String(raw.user_id || '');
      if (!targetId || targetId === fromUserId) return;
      let subs = presenceSubs.get(targetId);
      if (!subs) {
        subs = new Set();
        presenceSubs.set(targetId, subs);
      }
      subs.add(fromUserId);
      send(ws, { type: 'presence', user_id: targetId, online: isOnline(targetId) });
      return;
    }

    case 'unsubscribe_presence': {
      const targetId = String(raw.user_id || '');
      if (!targetId) return;
      presenceSubs.get(targetId)?.delete(fromUserId);
      return;
    }
  }
}

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url || '', true);
    handle(req, res, parsedUrl);
  });

  const wss = new WebSocketServer({ noServer: true });

  // Heartbeat — terminate dead clients every 30s
  const heartbeat = setInterval(() => {
    for (const set of connections.values()) {
      for (const ws of set) {
        if (!ws.isAlive) {
          ws.terminate();
          continue;
        }
        ws.isAlive = false;
        ws.ping();
      }
    }
  }, 30_000);

  server.on('close', () => clearInterval(heartbeat));

  server.on('upgrade', (request, socket, head) => {
    const { pathname } = parse(request.url || '');
    if (pathname !== '/ws') {
      socket.destroy();
      return;
    }

    const userId = authUser(request);
    if (!userId) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (ws) => {
      const client = ws as AuthedSocket;
      client.userId = userId;
      client.isAlive = true;

      let set = connections.get(userId);
      const wasOffline = !set || set.size === 0;
      if (!set) {
        set = new Set();
        connections.set(userId, set);
      }
      set.add(client);
      if (wasOffline) broadcastPresence(userId, true);

      client.on('pong', () => { client.isAlive = true; });

      client.on('close', () => {
        const s = connections.get(userId);
        s?.delete(client);
        if (s && s.size === 0) {
          connections.delete(userId);
          broadcastPresence(userId, false);
          // Drop any presence subscriptions this user had so the map
          // doesn't accumulate dead entries.
          for (const subs of presenceSubs.values()) subs.delete(userId);
        }
      });

      client.on('message', async (data) => {
        let msg: WSClientMessage;
        try {
          msg = JSON.parse(data.toString());
        } catch {
          send(client, { type: 'error', error: 'invalid JSON' });
          return;
        }
        try {
          await handleClientMessage(client, msg);
        } catch (err) {
          console.error('[ws] handler error', err);
          send(client, { type: 'error', error: (err as Error).message });
        }
      });

      send(client, { type: 'connected', userId });
    });
  });

  server.listen(port, () => {
    console.log(`> Ready on http://localhost:${port}  (ws://localhost:${port}/ws)`);
  });
});
