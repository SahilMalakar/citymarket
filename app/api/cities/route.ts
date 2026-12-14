import { query } from '@/lib/db';
import { jsonOk } from '@/lib/utils';
import { CITIES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET() {
  const r = await query<{ city: string; count: string }>(
    `SELECT city, count(*)::text AS count
     FROM listings WHERE status = 'active'
     GROUP BY city ORDER BY count(*) DESC`,
  );
  const counts = new Map(r.rows.map((row) => [row.city, parseInt(row.count, 10)]));
  const cities: { name: string; listing_count: number }[] = CITIES.map((name) => ({
    name,
    listing_count: counts.get(name) ?? 0,
  }));
  // include any cities that show up in the data but aren't in our curated list
  for (const row of r.rows) {
    if (!CITIES.includes(row.city as (typeof CITIES)[number])) {
      cities.push({ name: row.city, listing_count: parseInt(row.count, 10) });
    }
  }
  return jsonOk({ cities });
}
