import { Hero } from '@/components/Hero';
import { CategoryGrid } from '@/components/CategoryGrid';
import { FeaturedListings } from '@/components/FeaturedListings';
import { CityShowcase } from '@/components/CityShowcase';
import { StatsSection } from '@/components/StatsSection';
import { HowItWorks } from '@/components/HowItWorks';
import { CTA } from '@/components/CTA';
import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { CATEGORIES, CITIES } from '@/lib/constants';
import type { Category, ListingWithSeller } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function loadHomeData() {
  try {
    const me = await getCurrentUserId();
    const [featured, cities, cats, stats] = await Promise.all([
      query<ListingWithSeller>(
        `SELECT l.*, l.created_at::text AS created_at,
                u.name AS seller_name, u.avatar_url AS seller_avatar,
                (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
                EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $1) AS is_favorited
         FROM listings l JOIN users u ON u.id = l.user_id
         WHERE l.status = 'active'
         ORDER BY l.views DESC, l.created_at DESC
         LIMIT 8`,
        [me],
      ),
      query<{ city: string; count: string }>(
        `SELECT city, count(*)::text AS count FROM listings
         WHERE status = 'active' GROUP BY city ORDER BY count(*) DESC`,
      ),
      query<{ category: string; count: string }>(
        `SELECT category, count(*)::text AS count FROM listings
         WHERE status = 'active' GROUP BY category`,
      ),
      query<{ listings: string; users: string; cities: string; sold: string }>(
        `SELECT
           (SELECT count(*) FROM listings WHERE status = 'active')::text AS listings,
           (SELECT count(*) FROM users)::text AS users,
           (SELECT count(DISTINCT city) FROM listings WHERE status = 'active')::text AS cities,
           (SELECT count(*) FROM listings WHERE status = 'sold')::text AS sold`,
      ),
    ]);

    const cityCounts = new Map(cities.rows.map((c) => [c.city, parseInt(c.count, 10)]));
    const catCounts = new Map(cats.rows.map((c) => [c.category, parseInt(c.count, 10)]));

    return {
      featured: featured.rows,
      cities: CITIES.map((name) => ({ name, listing_count: cityCounts.get(name) ?? 0 })),
      categories: CATEGORIES.map((c) => ({ ...c, count: catCounts.get(c.slug) ?? 0 })) as Category[],
      stats: {
        listings: parseInt(stats.rows[0].listings, 10),
        users: parseInt(stats.rows[0].users, 10),
        cities: parseInt(stats.rows[0].cities, 10),
        sold: parseInt(stats.rows[0].sold, 10),
      },
    };
  } catch (err) {
    console.error('[home] failed to load data', err);
    return {
      featured: [],
      cities: CITIES.map((name) => ({ name, listing_count: 0 })),
      categories: CATEGORIES.map((c) => ({ ...c, count: 0 })) as Category[],
      stats: { listings: 0, users: 0, cities: 0, sold: 0 },
      dbError: true,
    };
  }
}

export default async function HomePage() {
  const data = await loadHomeData();
  return (
    <>
      <Hero cities={[...CITIES]} />
      {('dbError' in data) && (
        <div className="max-w-3xl mx-auto -mt-8 mb-8 px-4 md:px-6">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 p-4 text-sm">
            <strong>Database not reachable.</strong> Run <code className="px-1.5 py-0.5 rounded bg-amber-100">npm run seed</code> to create and seed Postgres.
          </div>
        </div>
      )}
      <CategoryGrid categories={data.categories} />
      <FeaturedListings listings={data.featured} />
      <StatsSection {...data.stats} />
      <CityShowcase cities={data.cities} />
      <HowItWorks />
      <CTA />
    </>
  );
}
