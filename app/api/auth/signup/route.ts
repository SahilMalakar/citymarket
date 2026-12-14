import { query, one } from '@/lib/db';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, 'Invalid JSON');
  const email = String(body.email || '').toLowerCase().trim();
  const name = String(body.name || '').trim();
  const password = String(body.password || '');
  const city = body.city ? String(body.city) : null;

  if (!email.includes('@')) return jsonError(400, 'Invalid email');
  if (name.length < 2) return jsonError(400, 'Name too short');
  if (password.length < 6) return jsonError(400, 'Password must be at least 6 characters');

  const existing = await one<{ id: string }>('SELECT id FROM users WHERE email = $1', [email]);
  if (existing) return jsonError(409, 'Email already in use');

  const r = await query<{ id: string }>(
    `INSERT INTO users (email, name, password, city, avatar_url)
     VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [email, name, hashPassword(password), city, `https://i.pravatar.cc/200?u=${encodeURIComponent(email)}`],
  );
  setSessionCookie(r.rows[0].id);
  return jsonOk({ id: r.rows[0].id, email, name });
}
