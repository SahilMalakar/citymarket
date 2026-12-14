import { query } from '@/lib/db';
import { jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const r = await query<{
    listings: string; users: string; cities: string; sold: string;
  }>(
    `SELECT
       (SELECT count(*) FROM listings WHERE status = 'active')::text AS listings,
       (SELECT count(*) FROM users)::text AS users,
       (SELECT count(DISTINCT city) FROM listings WHERE status = 'active')::text AS cities,
       (SELECT count(*) FROM listings WHERE status = 'sold')::text AS sold`,
  );
  const row = r.rows[0];
  return jsonOk({
    listings: parseInt(row.listings, 10),
    users: parseInt(row.users, 10),
    cities: parseInt(row.cities, 10),
    sold: parseInt(row.sold, 10),
  });
}
