import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonOk } from '@/lib/utils';
import type { ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { city: string } }) {
  const cityName = decodeURIComponent(params.city);
  const me = await getCurrentUserId();
  const r = await query<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $2) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE l.city = $1 AND l.status = 'active'
     ORDER BY l.created_at DESC
     LIMIT 50`,
    [cityName, me],
  );
  return jsonOk({ city: cityName, listings: r.rows, count: r.rows.length });
}
