import { notFound } from 'next/navigation';
import { one, query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import type { ListingWithSeller, User } from '@/lib/types';
import { UserProfileClient } from './UserProfileClient';

export const dynamic = 'force-dynamic';

export default async function UserPage({ params }: { params: { id: string } }) {
  const user = await one<User>(
    `SELECT id, email, name, avatar_url, city, bio, created_at::text
     FROM users WHERE id = $1`,
    [params.id],
  ).catch(() => null);

  if (!user) notFound();

  const me = await getCurrentUserId();
  const listings = await query<ListingWithSeller>(
    `SELECT l.id, l.user_id, l.title, l.description, l.price_cents, l.currency,
            l.category, l.condition, l.city, l.images, l.views, l.status,
            l.created_at::text AS created_at,
            u.name AS seller_name, u.avatar_url AS seller_avatar,
            (SELECT count(*)::int FROM favorites f WHERE f.listing_id = l.id) AS favorite_count,
            EXISTS (SELECT 1 FROM favorites fme WHERE fme.listing_id = l.id AND fme.user_id = $2) AS is_favorited
     FROM listings l JOIN users u ON u.id = l.user_id
     WHERE l.user_id = $1 AND l.status = 'active'
     ORDER BY l.created_at DESC`,
    [params.id, me],
  ).catch(() => ({ rows: [] as ListingWithSeller[] }));

  return <UserProfileClient user={user} listings={listings.rows} />;
}
