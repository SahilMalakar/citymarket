import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonOk } from '@/lib/utils';
import type { ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim();
  const city = url.searchParams.get('city');
  const minPrice = url.searchParams.get('min');
  const maxPrice = url.searchParams.get('max');
  const me = await getCurrentUserId();

  if (!q && !city && !minPrice && !maxPrice) {
    return jsonOk({ listings: [], count: 0 });
  }

  const where: string[] = [`l.status = 'active'`];
  const params: unknown[] = [me];

  if (q) {
    params.push(`%${q}%`);
    where.push(`(l.title ILIKE $${params.length} OR l.description ILIKE $${params.length})`);
  }
  if (city) {
    params.push(city);
    where.push(`l.city = $${params.length}`);
  }
  if (minPrice) {
    params.push(parseInt(minPrice, 10) * 100);
    where.push(`l.price_cents >= $${params.length}`);
  }
  if (maxPrice) {
    params.push(parseInt(maxPrice, 10) * 100);
    where.push(`l.price_cents <= $${params.length}`);
  }

  const r = await query<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $1) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY l.created_at DESC
     LIMIT 50`,
    params,
  );
  return jsonOk({ listings: r.rows, count: r.rows.length, query: q });
}
