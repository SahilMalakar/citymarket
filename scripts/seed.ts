/* eslint-disable no-console */
import { Client } from 'pg';
import { randomBytes, scryptSync } from 'node:crypto';
import { CITIES } from '../lib/constants';

const DB_USER = process.env.DB_USER || 'postgres';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_PORT = parseInt(process.env.DB_PORT || '5432', 10);
const DB_NAME = process.env.DB_NAME || 'citymarket';

function pwHash(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function connectOpts(database: string) {
  return {
    user: DB_USER,
    host: DB_HOST,
    password: DB_PASSWORD || undefined,
    port: DB_PORT,
    database,
  };
}

async function ensureDatabase() {
  const admin = new Client(connectOpts('postgres'));
  await admin.connect();
  const r = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
  if (r.rowCount === 0) {
    console.log(`→ creating database "${DB_NAME}"`);
    // identifier can't be parameterized; we built DB_NAME from a quoted env value
    await admin.query(`CREATE DATABASE "${DB_NAME.replace(/"/g, '""')}"`);
  } else {
    console.log(`→ database "${DB_NAME}" already exists`);
  }
  await admin.end();
}

const SCHEMA = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email       text UNIQUE NOT NULL,
  name        text NOT NULL,
  password    text NOT NULL,
  avatar_url  text,
  city        text,
  bio         text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS listings (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title        text NOT NULL,
  description  text NOT NULL,
  price_cents  integer NOT NULL,
  currency     text NOT NULL DEFAULT 'USD',
  category     text NOT NULL,
  condition    text NOT NULL DEFAULT 'good',
  city         text NOT NULL,
  images       text[] NOT NULL DEFAULT '{}',
  views        integer NOT NULL DEFAULT 0,
  status       text NOT NULL DEFAULT 'active',
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS listings_city_idx ON listings (city);
CREATE INDEX IF NOT EXISTS listings_category_idx ON listings (category);
CREATE INDEX IF NOT EXISTS listings_status_idx ON listings (status);
CREATE INDEX IF NOT EXISTS listings_created_idx ON listings (created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id     uuid REFERENCES users(id) ON DELETE CASCADE,
  listing_id  uuid REFERENCES listings(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id  uuid NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  from_user   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body        text NOT NULL,
  read        boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_to_user_idx ON messages (to_user, read);
`;

const SEED_USERS = [
  { email: 'maya@demo.io',    name: 'Maya Patel',     city: 'San Francisco', bio: 'Plant lover. Collector of mid-century chairs.' },
  { email: 'leo@demo.io',     name: 'Leo Tanaka',     city: 'Brooklyn',      bio: 'Selling gear from old projects.' },
  { email: 'priya@demo.io',   name: 'Priya Shah',     city: 'Austin',        bio: 'Audiophile. Will pack carefully.' },
  { email: 'jordan@demo.io',  name: 'Jordan Reyes',   city: 'Seattle',       bio: 'Bikes & climbing gear.' },
  { email: 'sasha@demo.io',   name: 'Sasha Lin',      city: 'New York',      bio: 'Books, vinyl, the occasional camera.' },
];

const TEMPLATE_LISTINGS: Array<{
  title: string; description: string; price: number; category: string; condition: string;
  images: string[];
}> = [
  {
    title: 'Eames-style lounge chair (walnut + black leather)',
    description: 'Replica in great shape. Cushions firm, no scuffs on the wood. Just don’t have the space anymore.',
    price: 38000, category: 'furniture', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1200&q=80'],
  },
  {
    title: 'MacBook Pro 14" M2 Pro — 1TB',
    description: 'Bought last year, used mostly for writing. Battery cycle count under 80. Comes with original box.',
    price: 165000, category: 'electronics', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1200&q=80'],
  },
  {
    title: 'Vintage Pentax K1000 + 50mm lens',
    description: 'Working condition, light meter accurate. Great first film camera.',
    price: 14500, category: 'electronics', condition: 'good',
    images: ['https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=1200&q=80'],
  },
  {
    title: 'Specialized Allez road bike (54cm)',
    description: 'Tuned up last month, new bar tape. Pedals included. Pickup only.',
    price: 62000, category: 'sports', condition: 'good',
    images: ['https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1200&q=80'],
  },
  {
    title: 'Marshall Kilburn II portable speaker',
    description: 'Loud, clean sound. Strap is a little worn but solid.',
    price: 18000, category: 'electronics', condition: 'good',
    images: ['https://images.unsplash.com/photo-1545454675-3531b543be5d?w=1200&q=80'],
  },
  {
    title: 'IKEA Strandmon armchair — dark green',
    description: 'Pet-free home. Almost no wear on the fabric.',
    price: 18000, category: 'furniture', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=1200&q=80'],
  },
  {
    title: 'Penguin Classics box set (40 books)',
    description: 'Read maybe ten of them. Spines all intact.',
    price: 12000, category: 'books', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1512820790803-83ca734da794?w=1200&q=80'],
  },
  {
    title: 'Patagonia Nano Puff jacket — size M',
    description: 'Worn one season. Charcoal. No rips, fully waterproof zippers.',
    price: 9500, category: 'clothing', condition: 'good',
    images: ['https://images.unsplash.com/photo-1551028719-00167b16eac5?w=1200&q=80'],
  },
  {
    title: 'Monstera deliciosa — large, well established',
    description: 'About 4ft tall, in a 14" terracotta pot. Pickup only — it is heavy.',
    price: 8000, category: 'home', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1614594975525-e45190c55d0b?w=1200&q=80'],
  },
  {
    title: 'Nintendo Switch OLED + 4 games',
    description: 'Zelda TOTK, Mario Wonder, Animal Crossing, Hades. Boxed.',
    price: 32000, category: 'toys', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1612036782180-6f0822045d23?w=1200&q=80'],
  },
  {
    title: 'Mid-century teak sideboard',
    description: 'Real teak, dovetail joinery. One small ring on top, otherwise mint.',
    price: 75000, category: 'furniture', condition: 'good',
    images: ['https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=1200&q=80'],
  },
  {
    title: 'Sony WH-1000XM5 headphones',
    description: 'Bought for travel that didn’t happen. Sealed, never used.',
    price: 28000, category: 'electronics', condition: 'new',
    images: ['https://images.unsplash.com/photo-1583394838336-acd977736f90?w=1200&q=80'],
  },
  {
    title: 'Acrylic on canvas — "Coast at Dusk"',
    description: 'Original work, 24x36. Signed on back.',
    price: 22000, category: 'art', condition: 'new',
    images: ['https://images.unsplash.com/photo-1549887534-1541e9326642?w=1200&q=80'],
  },
  {
    title: '2018 Vespa Primavera 150',
    description: 'About 4k miles. Recent service, new tires. Title in hand.',
    price: 350000, category: 'vehicles', condition: 'good',
    images: ['https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=1200&q=80'],
  },
  {
    title: 'Rare Murakami first edition — hardback',
    description: 'Norwegian Wood, US first printing, dust jacket intact.',
    price: 15000, category: 'books', condition: 'good',
    images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=1200&q=80'],
  },
  {
    title: 'Cannondale mountain bike — medium',
    description: 'Hardtail, hydraulic disc brakes, recent tune.',
    price: 48000, category: 'sports', condition: 'good',
    images: ['https://images.unsplash.com/photo-1576435728678-68d0fbf94e91?w=1200&q=80'],
  },
  {
    title: 'Le Creuset 5.5qt Dutch oven — marine blue',
    description: 'Used twice, basically new. Original box.',
    price: 22000, category: 'home', condition: 'like_new',
    images: ['https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1200&q=80'],
  },
  {
    title: 'iPad Pro 12.9 with Magic Keyboard',
    description: 'Includes Pencil 2. Tiny scuff on the keyboard.',
    price: 95000, category: 'electronics', condition: 'good',
    images: ['https://images.unsplash.com/photo-1561154464-82e9adf32764?w=1200&q=80'],
  },
];

async function applySchemaAndSeed() {
  const db = new Client(connectOpts(DB_NAME));
  await db.connect();
  console.log('→ applying schema');
  await db.query(SCHEMA);

  const existing = await db.query<{ count: string }>('SELECT count(*)::text FROM users');
  const hadUsers = parseInt(existing.rows[0].count, 10) > 0;
  let userIds: string[] = [];

  if (hadUsers) {
    console.log('→ users already present, skipping user/listing seed');
    const ids = await db.query<{ id: string; email: string }>(
      `SELECT id, email FROM users WHERE email = ANY($1)
       ORDER BY array_position($1, email)`,
      [SEED_USERS.map((u) => u.email)],
    );
    userIds = ids.rows.map((r) => r.id);
  } else {
    console.log('→ inserting users');
    for (const u of SEED_USERS) {
      const r = await db.query<{ id: string }>(
        `INSERT INTO users (email, name, password, city, bio, avatar_url)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [u.email, u.name, pwHash('password'), u.city, u.bio,
         `https://i.pravatar.cc/200?u=${encodeURIComponent(u.email)}`],
      );
      userIds.push(r.rows[0].id);
    }

    console.log(`→ inserting ${TEMPLATE_LISTINGS.length} listings`);
    for (let i = 0; i < TEMPLATE_LISTINGS.length; i++) {
      const t = TEMPLATE_LISTINGS[i];
      const userId = userIds[i % userIds.length];
      const city = CITIES[i % CITIES.length];
      await db.query(
        `INSERT INTO listings
          (user_id, title, description, price_cents, category, condition, city, images, views, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, now() - ($10 || ' hours')::interval)`,
        [
          userId, t.title, t.description, t.price, t.category, t.condition,
          city, t.images, Math.floor(Math.random() * 800), i * 7,
        ],
      );
    }
  }

  // Demo messages are idempotent: only inserted when there are no messages
  // between these specific demo users for the demo listings.
  if (userIds.length < 3) {
    console.log('→ demo users not found, skipping message seed');
  } else {
    const messageCount = await db.query<{ count: string }>('SELECT count(*)::text FROM messages');
    if (parseInt(messageCount.rows[0].count, 10) > 0) {
      console.log('→ messages already present, skipping conversation seed');
      await db.end();
      return;
    }
  }

  console.log('→ inserting demo conversation');
  const [mayaId, leoId, priyaId] = userIds;
  const leoListing = await db.query<{ id: string }>(
    `SELECT id FROM listings WHERE user_id = $1 LIMIT 1`,
    [leoId],
  );
  const mayaListing = await db.query<{ id: string }>(
    `SELECT id FROM listings WHERE user_id = $1 LIMIT 1`,
    [mayaId],
  );

  if (leoListing.rows[0] && mayaListing.rows[0]) {
    // a multi-turn thread between Maya (buyer) and Leo (seller)
    await db.query(
      `INSERT INTO messages (listing_id, from_user, to_user, body, read, created_at) VALUES
        ($1, $2, $3, $4, true,  now() - interval '3 hours'),
        ($1, $2, $3, $5, true,  now() - interval '2 hours 50 minutes'),
        ($1, $3, $2, $6, true,  now() - interval '2 hours'),
        ($1, $2, $3, $7, false, now() - interval '1 hour')`,
      [
        leoListing.rows[0].id, mayaId, leoId,
        'Hey! Is this still available?',
        'Would you take $30 for it?',
        'Yes still here. $35 firm, but I can hold it for you today.',
        'Deal — can I swing by around 6?',
      ],
    );
    // an unread message from Priya to Maya about Maya's listing
    await db.query(
      `INSERT INTO messages (listing_id, from_user, to_user, body, read, created_at)
       VALUES ($1, $2, $3, $4, false, now() - interval '20 minutes')`,
      [
        mayaListing.rows[0].id, priyaId, mayaId,
        "Hi Maya — is the chair still around? I'm 5 min away.",
      ],
    );
  }

  console.log('✓ seed complete');
  console.log('  demo logins (password is "password" for all):');
  console.log('    maya@demo.io   — Maya Patel');
  console.log('    leo@demo.io    — Leo Tanaka');
  console.log('    priya@demo.io  — Priya Shah');
  await db.end();
}

(async () => {
  console.log(`→ connecting to postgres at ${DB_HOST}:${DB_PORT} as ${DB_USER}`);
  try {
    await ensureDatabase();
    await applySchemaAndSeed();
  } catch (err) {
    console.error('seed failed:', err);
    process.exit(1);
  }
})();

