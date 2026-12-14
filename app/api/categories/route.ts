import { query } from '@/lib/db';
import { jsonOk } from '@/lib/utils';
import { CATEGORIES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET() {
  const r = await query<{ category: string; count: string }>(
    `SELECT category, count(*)::text AS count
     FROM listings WHERE status = 'active'
     GROUP BY category`,
  );
  const counts = new Map(r.rows.map((row) => [row.category, parseInt(row.count, 10)]));
  const categories = CATEGORIES.map((c) => ({ ...c, count: counts.get(c.slug) ?? 0 }));
  return jsonOk({ categories });
}
