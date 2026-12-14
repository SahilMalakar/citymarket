import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';
import type { ChatMessage } from '@/lib/ws-protocol';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const url = new URL(req.url);
  const listingId = url.searchParams.get('listing');
  const otherId = url.searchParams.get('with');
  if (!listingId || !otherId) return jsonError(400, 'listing and with required');

  const listing = await one<{
    id: string; title: string; images: string[]; price_cents: number;
    currency: string; city: string; user_id: string;
  }>(
    `SELECT id, title, images, price_cents, currency, city, user_id
     FROM listings WHERE id = $1`,
    [listingId],
  );
  if (!listing) return jsonError(404, 'Listing not found');

  const other = await one<{ id: string; name: string; avatar_url: string | null; city: string | null }>(
    `SELECT id, name, avatar_url, city FROM users WHERE id = $1`,
    [otherId],
  );
  if (!other) return jsonError(404, 'User not found');

  const r = await query<ChatMessage>(
    `SELECT id, listing_id, from_user, to_user, body, read,
            created_at::text AS created_at
     FROM messages
     WHERE listing_id = $1
       AND ((from_user = $2 AND to_user = $3) OR (from_user = $3 AND to_user = $2))
     ORDER BY created_at ASC`,
    [listingId, userId, otherId],
  );

  // mark messages from the other side as read so the inbox badge clears
  await query(
    `UPDATE messages SET read = true
     WHERE listing_id = $1 AND from_user = $2 AND to_user = $3 AND read = false`,
    [listingId, otherId, userId],
  );

  return jsonOk({ messages: r.rows, listing, other });
}
