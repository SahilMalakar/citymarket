import { query } from '@/lib/db';
import { CITIES } from '@/lib/constants';
import { CityShowcase } from '@/components/CityShowcase';

export const dynamic = 'force-dynamic';

async function getCities() {
  try {
    const r = await query<{ city: string; count: string }>(
      `SELECT city, count(*)::text AS count FROM listings
       WHERE status='active' GROUP BY city`,
    );
    const counts = new Map(r.rows.map((c) => [c.city, parseInt(c.count, 10)]));
    return CITIES.map((name) => ({ name, listing_count: counts.get(name) ?? 0 }));
  } catch {
    return CITIES.map((name) => ({ name, listing_count: 0 }));
  }
}

export default async function CitiesPage() {
  const cities = await getCities();
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 pt-8 pb-12">
      <div className="mb-8">
        <h1 className="font-display font-bold text-4xl md:text-5xl">Cities</h1>
        <p className="text-ink-600 mt-2 max-w-2xl">
          Pick where you live. Listings are local — what you see is what's in your neighborhood.
        </p>
      </div>
      <CityShowcase cities={cities} />
    </div>
  );
}
