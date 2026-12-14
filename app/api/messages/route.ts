import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const r = await query(
    `SELECT m.id, m.body, m.read, m.created_at::text AS created_at,
            m.listing_id, l.title AS listing_title,
            m.from_user, fu.name AS from_name, fu.avatar_url AS from_avatar
     FROM messages m
     JOIN listings l ON l.id = m.listing_id
     JOIN users fu  ON fu.id = m.from_user
     WHERE m.to_user = $1
     ORDER BY m.created_at DESC
     LIMIT 100`,
    [userId],
  );
  return jsonOk({ messages: r.rows });
}

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const body = (await req.json().catch(() => null)) as
    | { listing_id?: string; body?: string }
    | null;
  if (!body?.listing_id || !body.body?.trim()) {
    return jsonError(400, 'listing_id and body required');
  }

  const listing = await one<{ user_id: string }>(
    'SELECT user_id FROM listings WHERE id = $1',
    [body.listing_id],
  );
  if (!listing) return jsonError(404, 'Listing not found');
  if (listing.user_id === userId) return jsonError(400, 'You cannot message your own listing');

  const r = await query<{ id: string }>(
    `INSERT INTO messages (listing_id, from_user, to_user, body)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [body.listing_id, userId, listing.user_id, body.body.trim()],
  );
  return jsonOk({ id: r.rows[0].id, sent: true });
}
