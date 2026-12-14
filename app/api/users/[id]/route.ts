import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';
import type { ListingWithSeller, User } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const user = await one<User>(
    `SELECT id, email, name, avatar_url, city, bio, created_at::text
     FROM users WHERE id = $1`,
    [params.id],
  );
  if (!user) return jsonError(404, 'User not found');

  const me = await getCurrentUserId();
  const listings = await query<ListingWithSeller>(
    `SELECT l.id, l.user_id, l.title, l.description, l.price_cents, l.currency,
            l.category, l.condition, l.city, l.images, l.views, l.status,
            l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $2) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE l.user_id = $1
     ORDER BY l.created_at DESC LIMIT 20`,
    [params.id, me],
  );
  return jsonOk({ user, listings: listings.rows });
}
