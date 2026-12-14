import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';
import type { ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const r = await query<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f2 WHERE f2.listing_id = l.id) AS favorite_count,
            true AS is_favorited
     FROM favorites f
     JOIN listings l ON l.id = f.listing_id
     JOIN users u ON u.id = l.user_id
     WHERE f.user_id = $1
     ORDER BY f.created_at DESC`,
    [userId],
  );
  return jsonOk({ listings: r.rows });
}

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const body = (await req.json().catch(() => null)) as { listing_id?: string } | null;
  if (!body?.listing_id) return jsonError(400, 'listing_id required');

  await query(
    `INSERT INTO favorites (user_id, listing_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [userId, body.listing_id],
  );
  return jsonOk({ favorited: true });
}

export async function DELETE(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const url = new URL(req.url);
  const listingId = url.searchParams.get('listing_id');
  if (!listingId) return jsonError(400, 'listing_id required');

  await query(
    `DELETE FROM favorites WHERE user_id = $1 AND listing_id = $2`,
    [userId, listingId],
  );
  return jsonOk({ favorited: false });
}
