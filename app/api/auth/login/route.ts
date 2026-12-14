import { one } from '@/lib/db';
import { setSessionCookie, verifyPassword } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, 'Invalid JSON');
  const email = String(body.email || '').toLowerCase().trim();
  const password = String(body.password || '');

  const u = await one<{ id: string; password: string; name: string; email: string }>(
    'SELECT id, password, name, email FROM users WHERE email = $1',
    [email],
  );
  if (!u || !verifyPassword(password, u.password)) {
    return jsonError(401, 'Wrong email or password');
  }
  setSessionCookie(u.id);
  return jsonOk({ id: u.id, email: u.email, name: u.name });
}
