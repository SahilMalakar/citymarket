import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';
import type { ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const city = url.searchParams.get('city');
  const category = url.searchParams.get('category');
  const sort = url.searchParams.get('sort') || 'recent';
  const limit = Math.min(parseInt(url.searchParams.get('limit') || '24', 10), 100);
  const offset = parseInt(url.searchParams.get('offset') || '0', 10);
  const me = await getCurrentUserId();

  const where: string[] = [`l.status = 'active'`];
  const params: unknown[] = [me];
  if (city)     { params.push(city);     where.push(`l.city = $${params.length}`); }
  if (category) { params.push(category); where.push(`l.category = $${params.length}`); }

  const orderBy =
    sort === 'price_asc'  ? 'l.price_cents ASC' :
    sort === 'price_desc' ? 'l.price_cents DESC' :
    sort === 'popular'    ? 'l.views DESC' :
                            'l.created_at DESC';

  params.push(limit, offset);

  const r = await query<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $1) AS is_favorited
     FROM listings l
     JOIN users u ON u.id = l.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY ${orderBy}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return jsonOk({ listings: r.rows, count: r.rows.length });
}

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in to post a listing');

  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return jsonError(400, 'Invalid JSON');

  const title       = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const priceCents  = Math.round(Number(body.price_cents ?? body.price ?? 0));
  const category    = String(body.category || '').trim();
  const condition   = String(body.condition || 'good');
  const city        = String(body.city || '').trim();
  const images      = Array.isArray(body.images) ? body.images.map(String) : [];

  if (!title || !description || !category || !city) {
    return jsonError(400, 'title, description, category, and city are required');
  }
  if (!Number.isFinite(priceCents) || priceCents < 0) {
    return jsonError(400, 'price must be a non-negative number');
  }

  const r = await query(
    `INSERT INTO listings (user_id, title, description, price_cents, category, condition, city, images)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, created_at::text`,
    [userId, title, description, priceCents, category, condition, city, images],
  );
  return jsonOk({ id: r.rows[0].id, created_at: r.rows[0].created_at });
}
