# CityMarket

CityMarket is a location-oriented online marketplace inspired by **Facebook Marketplace**. It lets people discover items listed in their city, publish listings, save items they are interested in, view seller profiles, and communicate with sellers through real-time chat.

The application is built as a Next.js web app with a PostgreSQL database and a custom Node.js server that hosts both the HTTP application and the WebSocket chat service.

---

## Features

- **Marketplace browsing** — explore listings and discover items available nearby.
- **City-based discovery** — browse listings by city.
- **Categories and filters** — explore marketplace categories and filter/sort listings.
- **Keyword search** — search listings with city and price-range filters.
- **Listing management** — authenticated users can create, update, and delete their own listings.
- **Listing details and views** — view item details and track listing views.
- **Featured and trending listings** — surface popular listings.
- **Authentication** — sign up, log in, log out, and retrieve the current session.
- **Seller profiles** — view public seller profiles and their listings; users can update their own profile.
- **Favorites** — save and remove listings.
- **Real-time messaging** — chat with sellers using WebSockets.
- **Typing indicators and read receipts** — see when the other participant is typing and when messages have been read.
- **Online presence** — see whether another user is online.

## Technology stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 App Router |
| Language | TypeScript |
| Runtime | Node.js 18.17+ |
| Database | PostgreSQL |
| Database driver | `pg` |
| Real-time communication | WebSockets using `ws` |
| Authentication | Cookie-based sessions signed with HMAC-SHA256 |
| Password hashing | scrypt |
| Styling | Tailwind CSS |
| Animation | Framer Motion |
| Icons | lucide-react |
| Development runner | `tsx` |
| Production bundling | `esbuild` |
| Process management | PM2 (through the production script) |
| Production configuration | AWS Systems Manager Parameter Store (SSM) |

---

## Architecture overview

The Next.js HTTP application and WebSocket server run in **one Node.js process**.

- `server.ts` starts the Next.js application and attaches the WebSocket server at `/ws`.
- HTTP API routes and the WebSocket server use the same PostgreSQL connection pool.
- Both HTTP authentication and WebSocket authentication use the same signed session cookie.
- The WebSocket server handles chat delivery, typing events, read receipts, and online presence.

```mermaid
flowchart TB
    User[User / Browser]
    Next[Next.js App]
    API[REST API Routes]
    WS[WebSocket Server /ws]
    Auth[Cookie Session Authentication]
    DB[(PostgreSQL)]

    User --> Next
    Next --> API
    User <-->|Real-time chat| WS
    API --> Auth
    WS --> Auth
    API --> DB
    WS --> DB
```

---

## Application routes

### Main pages

| Route | Purpose |
|---|---|
| `/` | Marketplace landing page |
| `/browse` | Browse and filter listings |
| `/listings/[id]` | Listing details and seller contact |
| `/sell` | Multi-step listing creation |
| `/cities` | City selection |
| `/profile` | Current user's profile, listings, and saved items |
| `/users/[id]` | Public seller profile |
| `/favorites` | Saved listings |
| `/messages` | Conversation inbox |
| `/messages/[listingId]/[otherId]` | Real-time conversation |
| `/auth` | Sign-in and sign-up |

### REST API

All API routes are under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Application liveness and database reachability |
| GET | `/api/stats` | Marketplace counters |
| GET | `/api/categories` | Categories and per-category counts |
| GET | `/api/cities` | Cities and per-city counts |
| GET | `/api/cities/[city]` | Listings in a selected city |
| GET | `/api/listings` | Browse listings with filters and sorting |
| POST | `/api/listings` | Create a listing (authentication required) |
| GET | `/api/listings/[id]` | Get listing details |
| PATCH | `/api/listings/[id]` | Update an owned listing |
| DELETE | `/api/listings/[id]` | Delete an owned listing |
| POST | `/api/listings/[id]/view` | Increment a listing's view counter |
| GET | `/api/listings/featured` | Get featured listings |
| GET | `/api/listings/trending` | Get trending listings |
| GET | `/api/search` | Search by keyword, city, and price range |
| GET | `/api/users/[id]` | Public seller profile and listings |
| PATCH | `/api/users/me` | Update the current user's profile |
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in and set the session cookie |
| POST | `/api/auth/logout` | Clear the session cookie |
| GET | `/api/auth/me` | Get the current user or `null` |
| GET | `/api/favorites` | Get the current user's saved listings |
| POST | `/api/favorites` | Save a listing |
| DELETE | `/api/favorites?listing_id=...` | Remove a saved listing |
| GET | `/api/conversations` | Get inbox conversations |
| GET | `/api/messages/thread?listing=...&with=...` | Get a conversation's message history |
| POST | `/api/messages` | Send a message through the REST endpoint |

Request bodies and detailed validation are defined in the corresponding route files.

---

## Real-time chat

The WebSocket endpoint is:

```text
/ws
```

A client connects using a valid `cm_session` cookie. After a successful connection, the server sends a `connected` event containing the authenticated user ID.

| Direction | Event | Purpose |
|---|---|---|
| Client → server | `send` | Send and persist a chat message |
| Client → server | `typing` | Notify the other participant that the user is typing |
| Client → server | `read` | Mark messages in the conversation as read |
| Client → server | `subscribe_presence` | Subscribe to another user's online status |
| Client → server | `unsubscribe_presence` | Stop receiving presence updates |
| Client → server | `ping` | Heartbeat |
| Server → client | `message` | Deliver a new message |
| Server → client | `typing` | Notify that the other participant is typing |
| Server → client | `read` | Notify that messages have been read |
| Server → client | `presence` | Report online/offline status |
| Server → client | `pong` | Heartbeat response |
| Server → client | `error` | Report an invalid or unauthorized request |

The client-side `ChatProvider` maintains a WebSocket connection, exposes send/subscribe helpers, and reconnects with exponential backoff. The server tracks per-user connections and uses a heartbeat.

---

## Project structure

```text
.
├── server.ts
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
├── .env.local
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── browse/
│   ├── listings/[id]/
│   ├── sell/
│   ├── cities/
│   ├── profile/
│   ├── users/[id]/
│   ├── favorites/
│   ├── messages/
│   ├── auth/
│   └── api/
│
├── components/
│   ├── AuthProvider.tsx
│   ├── ChatProvider.tsx
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── Hero.tsx
│   ├── ListingCard.tsx
│   ├── SafeImage.tsx
│   ├── CategoryGrid.tsx
│   ├── CityShowcase.tsx
│   ├── FeaturedListings.tsx
│   ├── StatsSection.tsx
│   ├── HowItWorks.tsx
│   └── CTA.tsx
│
├── lib/
│   ├── db.ts
│   ├── env.ts
│   ├── auth.ts
│   ├── auth-pure.ts
│   ├── ws-protocol.ts
│   ├── types.ts
│   ├── constants.ts
│   └── utils.ts
│
├── scripts/
│   └── seed.ts
│
└── tests/
    └── e2e.mjs
```

### Important modules

| File | Responsibility |
|---|---|
| `server.ts` | Starts Next.js HTTP handling and the WebSocket server; manages chat and presence connections. |
| `lib/db.ts` | Creates the PostgreSQL pool and exposes shared query helpers. |
| `lib/env.ts` | Loads configuration from local environment files and, when configured, AWS SSM Parameter Store. |
| `lib/auth-pure.ts` | Cookie parsing, scrypt password hashing, and HMAC-signed session token helpers. |
| `lib/auth.ts` | Adds Next.js cookie access helpers for API routes. |
| `lib/ws-protocol.ts` | Shared TypeScript message definitions for the WebSocket protocol. |
| `components/ChatProvider.tsx` | Maintains the browser's WebSocket connection and provides chat subscription/send helpers. |
| `scripts/seed.ts` | Creates the database if necessary, applies the schema, and inserts demo data. |
| `tests/e2e.mjs` | End-to-end tests for REST APIs, authentication, chat, and presence. |

---

## Getting started

### Prerequisites

- Node.js 18.17 or newer
- npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone <repository-url>
cd citymarket
```

Replace `<repository-url>` with the actual Git repository URL.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create or update `.env.local` in the project root:

```env
DB_USER=citymarket
DB_HOST=localhost
DB_PASSWORD=replace-with-your-local-database-password
DB_PORT=5432
DB_NAME=citymarket

SESSION_SECRET=replace-with-a-long-random-secret

# Optional: load production configuration from AWS SSM
# AWS_SSM_PATH=/citymarket/prod
# AWS_REGION=ap-southeast-2

# Application port (optional; defaults to the project's configured port)
PORT=3000
```

Use your own PostgreSQL credentials and a strong, unique session secret. Do not commit `.env.local` or production secrets to Git.

### 4. Create and seed the database

Run:

```bash
npm run seed
```

The seed script:

1. Connects to the default PostgreSQL `postgres` database.
2. Creates the `citymarket` database if it does not exist.
3. Applies the schema for users, listings, favorites, messages, and indexes.
4. Inserts demo users, approximately 18 listings across 10 cities, and a starter conversation.

The seed script is designed to be safe to run again; it skips data that has already been seeded.

The database role used by the seed script must be able to connect to PostgreSQL and create the `citymarket` database when it does not already exist.

### 5. Start the development server

```bash
npm run dev
```

The documented development URL is:

```text
http://localhost:3000
```

The WebSocket endpoint is:

```text
ws://localhost:3000/ws
```

To use another port:

```bash
PORT=4000 npm run dev
```

---

## Demo accounts

The seed data includes five demo accounts. The password for all seeded demo accounts is `password`.

| Email | Name | City |
|---|---|---|
| `maya@demo.io` | Maya Patel | San Francisco |
| `leo@demo.io` | Leo Tanaka | Brooklyn |
| `priya@demo.io` | Priya Shah | Austin |
| `jordan@demo.io` | Jordan Reyes | Seattle |
| `sasha@demo.io` | Sasha Lin | New York |

**Security:** These are development/demo credentials only. Do not use them for real users or leave demo accounts enabled on a public production deployment.

---

## Production build and start

The build and start steps are separate.

### Build

```bash
npm run build
```

The build runs the Next.js production build and bundles `server.ts` into `dist/server.js` using esbuild.

### Start with PM2

```bash
npm run prod
```

The production script starts the PM2 configuration in `ecosystem.config.js` and runs the compiled server. **It does not build the application.** Run `npm run build` before starting or restarting after code changes.

### Start directly without PM2

If the production build already exists:

```bash
npm start
```

This starts `dist/server.js` directly with `NODE_ENV=production`.

### Configure the production port

For the current EC2 deployment, the application is configured to use port `3040`:

```env
PORT=3040
```

The application should listen on the appropriate network interface for the deployment. For public production access, prefer exposing HTTPS through a reverse proxy (for example, Nginx) and proxying requests internally to the Node.js application on port `3040`, rather than relying on a public custom port.

The intended domain for this deployment is:

```text
https://codexa.live
```

The domain will work only after DNS, TLS/HTTPS, the reverse proxy, the EC2 security group, and the application process are configured correctly. A domain name by itself does not configure those services.

---

## AWS SSM configuration

The production environment uses AWS Systems Manager Parameter Store.

The application is configured to load parameters under:

```text
/citymarket/prod/
```

The deployment region is:

```text
ap-southeast-2
```

The application environment should include:

```env
AWS_SSM_PATH=/citymarket/prod
AWS_REGION=ap-southeast-2
PORT=3040
```

The parameter path contains the database connection settings and session secret. The EC2 instance's IAM role must have permission to read the required SSM parameters. If parameters use a customer-managed KMS key, the role also needs the appropriate decrypt permission.

Do not put secret values in this README, source control, shell history, or deployment logs. Keep `DB_PASSWORD` and `SESSION_SECRET` in SSM as secure parameters.

The environment loader reads SSM parameters when `AWS_SSM_PATH` is configured. Local `.env.local` values take precedence over SSM values according to the project's environment loader.

---

## Testing and validation

### TypeScript check

```bash
npm run typecheck
```

### End-to-end tests

Start the application in one terminal:

```bash
npm run dev
```

Run the tests in another terminal:

```bash
npm test
```

The test suite targets `http://localhost:3000` by default. To target a different host:

```bash
HOST=http://localhost:4000 npm test
```

Or set the port:

```bash
PORT=4000 npm test
```

The documented end-to-end suite covers:

- REST health, statistics, categories, cities, listing retrieval, and keyword search.
- Login and session-cookie authentication.
- Authenticated WebSocket handshake and rejection of unauthenticated upgrades.
- Two-way real-time message delivery.
- Typing indicators and read receipts.
- Presence subscriptions and online/offline transitions.
- Multiple tabs for the same user.

---

## Database reset

**Warning: This deletes the CityMarket database and its data.**

For a complete local reset and re-seed:

```bash
dropdb citymarket
npm run seed
```

Only run this when you intentionally want to discard the existing database contents. Do not run it against production data unless you explicitly intend to destroy that data and have a verified backup.

---

## Security and deployment notes

- Use a unique, high-entropy `SESSION_SECRET` in production.
- Keep database passwords and session secrets in AWS SSM SecureString parameters.
- Restrict PostgreSQL access; it should not be exposed publicly unless there is a specific secured requirement.
- Restrict EC2 inbound rules to the ports and sources the deployment actually needs.
- Use HTTPS for public traffic.
- Keep demo accounts and their shared password out of a public production environment.
- Back up the PostgreSQL database before destructive maintenance.
- Run the production build before restarting the production process after code changes.

---

## Current deployment reference

| Setting | Value |
|---|---|
| Application | CityMarket |
| Production domain | `codexa.live` |
| Application port | `3040` |
| Database | PostgreSQL |
| Database name | `citymarket` |
| SSM parameter path | `/citymarket/prod/` |
| AWS region | `ap-southeast-2` |
| WebSocket path | `/ws` |

---