import { notFound } from 'next/navigation';
import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import type { ListingWithSeller } from '@/lib/types';
import { ListingDetailClient } from './ListingDetailClient';

export const dynamic = 'force-dynamic';

export default async function ListingPage({ params }: { params: { id: string } }) {
  const me = await getCurrentUserId();

  const listing = await one<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $2) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE l.id = $1`,
    [params.id, me],
  ).catch(() => null);

  if (!listing) notFound();

  const more = await query<ListingWithSeller>(
    `SELECT l.*, l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $3) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE l.city = $1 AND l.id <> $2 AND l.status = 'active'
     ORDER BY l.created_at DESC LIMIT 4`,
    [listing.city, listing.id, me],
  ).catch(() => ({ rows: [] as ListingWithSeller[] }));

  return <ListingDetailClient listing={listing} related={more.rows} />;
}
