import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';
import type { ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';

type Ctx = { params: { id: string } };

export async function GET(_req: Request, { params }: Ctx) {
  const me = await getCurrentUserId();
  const row = await one<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $2) AS is_favorited
     FROM listings l
     JOIN users u ON u.id = l.user_id
     WHERE l.id = $1`,
    [params.id, me],
  );
  if (!row) return jsonError(404, 'Listing not found');
  return jsonOk({ listing: row });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const owner = await one<{ user_id: string }>(
    'SELECT user_id FROM listings WHERE id = $1',
    [params.id],
  );
  if (!owner) return jsonError(404, 'Listing not found');
  if (owner.user_id !== userId) return jsonError(403, 'Not your listing');

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, 'Invalid JSON');

  const allowed: Record<string, string> = {
    title: 'title', description: 'description', price_cents: 'price_cents',
    category: 'category', condition: 'condition', city: 'city',
    images: 'images', status: 'status',
  };
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, col] of Object.entries(allowed)) {
    if (body[key] === undefined) continue;
    values.push(body[key]);
    sets.push(`${col} = $${values.length}`);
  }
  if (sets.length === 0) return jsonError(400, 'No fields to update');
  values.push(params.id);

  const r = await query(
    `UPDATE listings SET ${sets.join(', ')} WHERE id = $${values.length}
     RETURNING id`,
    values,
  );
  return jsonOk({ id: r.rows[0].id, updated: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const r = await query(
    `DELETE FROM listings WHERE id = $1 AND user_id = $2 RETURNING id`,
    [params.id, userId],
  );
  if (r.rowCount === 0) return jsonError(404, 'Not found or not yours');
  return jsonOk({ deleted: true });
}
