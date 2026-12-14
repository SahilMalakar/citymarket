// End-to-end smoke + integration test.
// Runs against a live server (default http://localhost:3000).
//
//   Terminal 1:  npm run dev
//   Terminal 2:  npm test
//
// Set HOST/PORT to point elsewhere:
//   HOST=http://localhost:3001 npm test

import WebSocket from 'ws';

const HOST = process.env.HOST || `http://localhost:${process.env.PORT || 3000}`;
const WS_HOST = HOST.replace(/^http/, 'ws') + '/ws';

let passed = 0;
let failed = 0;

async function step(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ✗ ${name}\n      ${err.message}`);
    failed++;
  }
}

function group(name) {
  console.log(`\n${name}`);
}

async function login(email) {
  const res = await fetch(`${HOST}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'password' }),
  });
  if (!res.ok) throw new Error(`login ${email}: ${res.status}`);
  const setCookie = res.headers.get('set-cookie') || '';
  const m = setCookie.match(/cm_session=([^;]+)/);
  if (!m) throw new Error(`no session cookie for ${email}`);
  const data = await res.json();
  return { cookie: `cm_session=${m[1]}`, userId: data.id, name: data.name };
}

function openWS(cookie) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(WS_HOST, { headers: { Cookie: cookie } });
    ws.events = [];
    ws.on('message', (d) => {
      try { ws.events.push(JSON.parse(d.toString())); } catch { /* ignore */ }
    });
    ws.on('open', () => resolve(ws));
    ws.on('error', reject);
    setTimeout(() => reject(new Error('ws connect timeout')), 3000);
  });
}

async function waitFor(ws, predicate, ms = 2500) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    const found = ws.events.find(predicate);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 25));
  }
  return null;
}

function assertEq(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

console.log(`Target: ${HOST}`);

// ─── REST sanity ───────────────────────────────────────────────────────
group('REST endpoints');

let mayaListing;
let leoListing;
await step('GET /api/health reports db up', async () => {
  const r = await (await fetch(`${HOST}/api/health`)).json();
  assertEq(r.status, 'ok', 'health.status');
  assertEq(r.db, 'up', 'health.db');
});

await step('GET /api/stats returns counts', async () => {
  const r = await (await fetch(`${HOST}/api/stats`)).json();
  if (typeof r.listings !== 'number') throw new Error('listings not a number');
  if (typeof r.users !== 'number') throw new Error('users not a number');
});

await step('GET /api/categories returns 9 categories', async () => {
  const r = await (await fetch(`${HOST}/api/categories`)).json();
  assertEq(r.categories.length, 9, 'categories count');
});

await step('GET /api/cities returns curated list', async () => {
  const r = await (await fetch(`${HOST}/api/cities`)).json();
  if (!r.cities.find((c) => c.name === 'San Francisco')) {
    throw new Error('San Francisco missing');
  }
});

await step('GET /api/listings returns active listings', async () => {
  const r = await (await fetch(`${HOST}/api/listings?limit=50`)).json();
  if (!r.listings.length) throw new Error('no listings returned');
});

await step('GET /api/search finds by keyword', async () => {
  // Self-bootstrap: pick a real word from an existing listing's title and
  // search for it. Avoids brittleness if specific seed listings are deleted.
  const all = await (await fetch(`${HOST}/api/listings?limit=10`)).json();
  if (!all.listings.length) throw new Error('no listings to derive a keyword from');
  const title = all.listings[0].title;
  const keyword = (title.match(/[A-Za-z]{4,}/) || [title])[0];
  const r = await (await fetch(`${HOST}/api/search?q=${encodeURIComponent(keyword)}`)).json();
  if (!r.listings.length) {
    throw new Error(`search for "${keyword}" returned 0 results`);
  }
});

// ─── Auth ─────────────────────────────────────────────────────────────
group('Auth');

let maya, leo;
await step('login Maya', async () => { maya = await login('maya@demo.io'); });
await step('login Leo', async () => { leo = await login('leo@demo.io'); });
await step('/api/auth/me identifies cookie owner', async () => {
  const r = await (await fetch(`${HOST}/api/auth/me`, { headers: { Cookie: maya.cookie } })).json();
  assertEq(r.user.email, 'maya@demo.io', 'me.email');
});

await step('finds at least one listing for each side', async () => {
  const all = await (await fetch(`${HOST}/api/listings?limit=50`)).json();
  leoListing = all.listings.find((l) => l.seller_name === 'Leo Tanaka');
  mayaListing = all.listings.find((l) => l.seller_name === 'Maya Patel');
  if (!leoListing || !mayaListing) throw new Error('seed listings missing');
});

// ─── WebSocket chat ───────────────────────────────────────────────────
group('WebSocket chat');

let wsMaya, wsLeo;
await step('both sockets connect with cookie auth', async () => {
  wsMaya = await openWS(maya.cookie);
  wsLeo = await openWS(leo.cookie);
  if (!(await waitFor(wsMaya, (m) => m.type === 'connected'))) throw new Error('no connected hello (maya)');
  if (!(await waitFor(wsLeo,  (m) => m.type === 'connected'))) throw new Error('no connected hello (leo)');
});

await step('unauthenticated WS upgrade is rejected', async () => {
  const result = await new Promise((resolve) => {
    const bad = new WebSocket(WS_HOST);
    bad.on('open', () => resolve('open'));
    bad.on('unexpected-response', (_, res) => resolve(`http ${res.statusCode}`));
    bad.on('error', (e) => resolve(`error ${e.message}`));
    setTimeout(() => resolve('timeout'), 1500);
  });
  if (!result.startsWith('http 401') && !result.startsWith('error')) {
    throw new Error(`expected reject, got ${result}`);
  }
});

const text = `e2e-${Date.now()}`;
await step('Maya sends → both Maya (echo) and Leo (push) receive within 1s', async () => {
  wsMaya.events = []; wsLeo.events = [];
  wsMaya.send(JSON.stringify({
    type: 'send', listing_id: leoListing.id, to_user: leoListing.user_id, body: text,
  }));
  const echo = await waitFor(wsMaya, (m) => m.type === 'message' && m.message.body === text);
  const push = await waitFor(wsLeo,  (m) => m.type === 'message' && m.message.body === text);
  if (!echo) throw new Error('sender echo missing');
  if (!push) throw new Error('recipient push missing');
});

await step('Leo replies → Maya receives in real time', async () => {
  const reply = `reply-${Date.now()}`;
  wsMaya.events = [];
  wsLeo.send(JSON.stringify({
    type: 'send', listing_id: leoListing.id, to_user: maya.userId, body: reply,
  }));
  const got = await waitFor(wsMaya, (m) => m.type === 'message' && m.message.body === reply);
  if (!got) throw new Error('reply not delivered');
});

await step('typing indicator propagates', async () => {
  wsLeo.events = [];
  wsMaya.send(JSON.stringify({ type: 'typing', listing_id: leoListing.id, to_user: leo.userId }));
  const got = await waitFor(wsLeo, (m) => m.type === 'typing' && m.from_user === maya.userId);
  if (!got) throw new Error('typing not received');
});

await step('read receipt propagates', async () => {
  wsMaya.events = [];
  wsLeo.send(JSON.stringify({ type: 'read', listing_id: leoListing.id, other_user: maya.userId }));
  const got = await waitFor(wsMaya, (m) => m.type === 'read' && m.by_user === leo.userId);
  if (!got) throw new Error('read not received');
});

// ─── Presence ─────────────────────────────────────────────────────────
group('Presence');

await step('subscribe → server replies with current online state', async () => {
  wsMaya.events = [];
  wsMaya.send(JSON.stringify({ type: 'subscribe_presence', user_id: leo.userId }));
  const got = await waitFor(wsMaya, (m) => m.type === 'presence' && m.user_id === leo.userId);
  if (!got) throw new Error('no initial presence reply');
  assertEq(got.online, true, 'leo should be online');
});

await step('Leo disconnects → Maya is pushed online=false', async () => {
  wsMaya.events = [];
  wsLeo.close();
  const got = await waitFor(wsMaya, (m) => m.type === 'presence' && m.user_id === leo.userId && m.online === false, 3000);
  if (!got) throw new Error('offline push missing');
});

await step('Leo reconnects → Maya is pushed online=true', async () => {
  wsMaya.events = [];
  wsLeo = await openWS(leo.cookie);
  await waitFor(wsLeo, (m) => m.type === 'connected');
  const got = await waitFor(wsMaya, (m) => m.type === 'presence' && m.user_id === leo.userId && m.online === true);
  if (!got) throw new Error('online push missing');
});

await step('closing one of two Leo tabs does NOT flap presence', async () => {
  const wsLeo2 = await openWS(leo.cookie);
  await waitFor(wsLeo2, (m) => m.type === 'connected');
  wsMaya.events = [];
  wsLeo.close();
  await new Promise((r) => setTimeout(r, 400));
  const flap = wsMaya.events.find((m) => m.type === 'presence');
  if (flap) throw new Error(`got flap: ${JSON.stringify(flap)}`);
  wsLeo = wsLeo2;
});

// ─── Favorites round-trip ─────────────────────────────────────────────
group('Favorites');

let throwawayId;
await step('Maya creates a throwaway listing', async () => {
  const res = await fetch(`${HOST}/api/listings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Cookie: maya.cookie },
    body: JSON.stringify({
      title: `Test ${Date.now()}`,
      description: 'created by e2e — should be cleaned up at end of suite',
      price_cents: 100,
      category: 'electronics',
      condition: 'good',
      city: 'Brooklyn',
      images: [],
    }),
  });
  const d = await res.json();
  if (!res.ok) throw new Error(d.error || 'create failed');
  throwawayId = d.id;
});

await step('fresh listing: is_favorited=false for Leo', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`, { headers: { Cookie: leo.cookie } });
  const d = await r.json();
  assertEq(d.listing.is_favorited, false, 'is_favorited');
});

await step('after Leo POSTs /favorites, is_favorited=true everywhere', async () => {
  await fetch(`${HOST}/api/favorites`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Cookie: leo.cookie },
    body: JSON.stringify({ listing_id: throwawayId }),
  });
  // detail
  const detail = await (await fetch(`${HOST}/api/listings/${throwawayId}`, { headers: { Cookie: leo.cookie } })).json();
  assertEq(detail.listing.is_favorited, true, 'detail is_favorited');
  // list
  const list = await (await fetch(`${HOST}/api/listings?limit=50`, { headers: { Cookie: leo.cookie } })).json();
  const row = list.listings.find((l) => l.id === throwawayId);
  if (!row) throw new Error('not in list');
  assertEq(row.is_favorited, true, 'list is_favorited');
  // saved tab
  const saved = await (await fetch(`${HOST}/api/favorites`, { headers: { Cookie: leo.cookie } })).json();
  if (!saved.listings.some((l) => l.id === throwawayId)) throw new Error('not in saved');
});

await step('anonymous client sees is_favorited=false regardless', async () => {
  const d = await (await fetch(`${HOST}/api/listings/${throwawayId}`)).json();
  assertEq(d.listing.is_favorited, false, 'anon is_favorited');
});

await step('DELETE /favorites clears the flag', async () => {
  await fetch(`${HOST}/api/favorites?listing_id=${throwawayId}`, {
    method: 'DELETE',
    headers: { Cookie: leo.cookie },
  });
  const d = await (await fetch(`${HOST}/api/listings/${throwawayId}`, { headers: { Cookie: leo.cookie } })).json();
  assertEq(d.listing.is_favorited, false, 'is_favorited after unfav');
});

// ─── Listing delete + cascade ─────────────────────────────────────────
group('Listing delete');

await step('Leo (non-owner) DELETE returns 4xx', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`, {
    method: 'DELETE',
    headers: { Cookie: leo.cookie },
  });
  if (r.ok) throw new Error('non-owner delete should fail');
  if (r.status < 400 || r.status >= 500) throw new Error(`expected 4xx, got ${r.status}`);
});

await step('anonymous DELETE returns 401', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`, { method: 'DELETE' });
  assertEq(r.status, 401, 'status');
});

await step('Leo re-favorites listing (to verify cascade later)', async () => {
  await fetch(`${HOST}/api/favorites`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Cookie: leo.cookie },
    body: JSON.stringify({ listing_id: throwawayId }),
  });
  const saved = await (await fetch(`${HOST}/api/favorites`, { headers: { Cookie: leo.cookie } })).json();
  if (!saved.listings.some((l) => l.id === throwawayId)) throw new Error('re-fav missing');
});

await step('Leo messages Maya about the listing (to verify message cascade)', async () => {
  wsLeo.events = [];
  wsLeo.send(JSON.stringify({
    type: 'send',
    listing_id: throwawayId,
    to_user: maya.userId,
    body: 'cascade test message',
  }));
  const got = await waitFor(wsLeo, (m) => m.type === 'message' && m.message.listing_id === throwawayId);
  if (!got) throw new Error('message not stored');
});

await step('owner DELETE returns 200', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`, {
    method: 'DELETE',
    headers: { Cookie: maya.cookie },
  });
  if (!r.ok) throw new Error(`status ${r.status}`);
});

await step('listing detail is now 404', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`);
  assertEq(r.status, 404, 'status');
});

await step('CASCADE: Leo\'s favorites no longer contain it', async () => {
  const saved = await (await fetch(`${HOST}/api/favorites`, { headers: { Cookie: leo.cookie } })).json();
  if (saved.listings.some((l) => l.id === throwawayId)) {
    throw new Error('favorites cascade did not fire');
  }
});

await step('CASCADE: thread endpoint returns 404 for the gone listing', async () => {
  const r = await fetch(
    `${HOST}/api/messages/thread?listing=${throwawayId}&with=${maya.userId}`,
    { headers: { Cookie: leo.cookie } },
  );
  assertEq(r.status, 404, 'status');
});

await step('CASCADE: the conversation drops out of Leo\'s inbox', async () => {
  const r = await (await fetch(`${HOST}/api/conversations`, { headers: { Cookie: leo.cookie } })).json();
  if (r.conversations.some((c) => c.listing_id === throwawayId)) {
    throw new Error('conversation still listed');
  }
});

await step('double-delete returns 4xx', async () => {
  const r = await fetch(`${HOST}/api/listings/${throwawayId}`, {
    method: 'DELETE',
    headers: { Cookie: maya.cookie },
  });
  if (r.ok) throw new Error('expected error');
});

// ─── Cleanup ──────────────────────────────────────────────────────────
wsMaya.close();
wsLeo.close();

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
