# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

CityMarket — a local marketplace web app (list items, browse by city/category, save favorites, real-time chat with sellers). Next.js 14 (App Router) + TypeScript + Postgres (`pg`) + a custom `ws` WebSocket server, all in one Node process.

## Commands

```bash
npm install
npm run seed          # creates DB (if missing), applies schema, inserts demo data — safe to re-run
npm run dev           # custom server with hot-reload on :3000, ws at /ws
npm run typecheck     # tsc --noEmit
npm run lint          # next lint
npm test              # e2e suite — requires a running server (npm run dev in another terminal)
npm run prod          # next build && pm2 start ecosystem.config.js
npm start             # NODE_ENV=production tsx server.ts (no build step)
```

- Override port/host: `PORT=4000 npm run dev`, and `HOST=http://localhost:4000 npm test` for the test suite.
- Demo logins (password `password` for all): `maya@demo.io`, `leo@demo.io`, `priya@demo.io`, `jordan@demo.io`, `sasha@demo.io`.
- To wipe and re-seed: `dropdb citymarket && npm run seed`.
- There is no per-test runner — `tests/e2e.mjs` is a single Node script that runs all 20 tests against a live server.

## Environment / config

All `npm` scripts run through `./env.sh`, which:
- If `DOCKER=true`, assumes env vars are already injected.
- Else if `.env` exists, sources it (dev).
- Else (prod), pulls every parameter under `/citymarket/prod/` from AWS SSM via `aws ssm get-parameters-by-path` and exports it.

Required vars: `DB_USER`, `DB_HOST`, `DB_PASSWORD`, `DB_PORT`, `DB_NAME`, `SESSION_SECRET`, optional `PORT`. See `.env.example`.

## Architecture

### One process, two protocols
`server.ts` is the entrypoint. It boots Next.js for HTTP and attaches a raw `ws` `WebSocketServer` (`noServer: true`) to the same `http.Server`, handling the `/ws` upgrade manually. Both the HTTP handlers (API routes) and the WS server share the same `pg` pool (`lib/db.ts`) and the same session cookie scheme. Any change to auth or message persistence needs to stay consistent across both `app/api/**` routes and `server.ts`.

### Auth
- `lib/auth-pure.ts` — framework-free crypto: HMAC-SHA256 signed session tokens (`cm_session` cookie), scrypt password hashing, manual cookie-header parsing. This file must **not** import `next/headers` because `server.ts` uses it during the raw WS upgrade (before Next.js request context exists).
- `lib/auth.ts` — wraps the pure helpers with `next/headers`-based cookie get/set for use in API routes and server components.
- Session token = `base64url(userId.timestamp).sig`; verified with `timingSafeEqual`. No expiry check beyond the signature itself.

### WebSocket protocol (`lib/ws-protocol.ts`)
Shared discriminated-union types `WSClientMessage` / `WSServerMessage` consumed by both `server.ts` and `components/ChatProvider.tsx`. Server keeps two in-memory maps:
- `connections: Map<userId, Set<AuthedSocket>>` — supports multiple tabs/sockets per user; presence flips offline only when the set becomes empty.
- `presenceSubs: Map<targetUserId, Set<subscriberUserId>>` — who to notify on presence changes.

A 30s heartbeat (`ping`/`pong` + `isAlive` flag) terminates dead sockets. `send`/`typing`/`read` all validate against Postgres (e.g. confirms the listing and recipient exist) before broadcasting.

### Data layer
- `lib/db.ts` — lazily-created singleton `pg.Pool` (`getPool()`), plus `query()` / `one()` helpers. All API routes and `server.ts` go through these.
- `scripts/seed.ts` — connects to the default `postgres` database first, creates `citymarket` if missing, applies schema (`users`, `listings`, `favorites`, `messages` + indexes), and inserts demo users/listings/a starter conversation. Idempotent.

### Frontend
- `app/layout.tsx` wraps the app in `AuthProvider` (current-user context, fetched from `/api/auth/me`) and `ChatProvider` (single WS connection with exponential backoff reconnect, capped at 8s; exposes `connected`, `send()`, `subscribe()`).
- `components/ListingCard.tsx` and `components/SafeImage.tsx` are reused across browse/profile/search/favorites pages.
- The live chat UI (`app/messages/[listingId]/[otherId]/ConversationClient.tsx`) loads history via REST (`/api/messages/thread`) then streams new messages/typing/read-receipts/presence over the shared WS.

### REST API
All routes under `app/api/**`, following Next.js App Router route-handler conventions (`route.ts` per path, exporting `GET`/`POST`/etc). Most mutating routes require the `cm_session` cookie and check resource ownership (e.g. `PATCH`/`DELETE /api/listings/[id]`). See `README.md` for the full endpoint table — it's accurate and worth checking before adding/changing routes.

### Shared domain types
`lib/types.ts` (User, Listing, Message, etc.) and `lib/constants.ts` (`CATEGORIES`, `CITIES`, `CONDITIONS`) are the source of truth for enums/shapes used across both frontend and API routes — update both sides when changing one.
