import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  // Group messages by (listing, other_user); for each group, attach
  // the most recent message and an unread count from the other side.
  const r = await query<{
    listing_id: string;
    other_user: string;
    last_at: string;
    last_body: string;
    last_from: string;
    unread: number;
    listing_title: string;
    listing_image: string | null;
    other_name: string;
    other_avatar: string | null;
  }>(
    `WITH pairs AS (
       SELECT
         listing_id,
         CASE WHEN from_user = $1 THEN to_user ELSE from_user END AS other_user,
         max(created_at) AS last_at
       FROM messages
       WHERE from_user = $1 OR to_user = $1
       GROUP BY listing_id, other_user
     ),
     last_msg AS (
       SELECT DISTINCT ON (p.listing_id, p.other_user)
         p.listing_id, p.other_user, p.last_at,
         m.body AS last_body, m.from_user AS last_from
       FROM pairs p
       JOIN messages m
         ON m.listing_id = p.listing_id
        AND ((m.from_user = $1 AND m.to_user = p.other_user)
          OR (m.from_user = p.other_user AND m.to_user = $1))
        AND m.created_at = p.last_at
     )
     SELECT
       lm.listing_id,
       lm.other_user,
       lm.last_at::text AS last_at,
       lm.last_body,
       lm.last_from,
       (SELECT count(*)::int FROM messages m2
         WHERE m2.listing_id = lm.listing_id
           AND m2.from_user = lm.other_user
           AND m2.to_user = $1
           AND m2.read = false) AS unread,
       l.title AS listing_title,
       (l.images)[1] AS listing_image,
       u.name AS other_name,
       u.avatar_url AS other_avatar
     FROM last_msg lm
     JOIN listings l ON l.id = lm.listing_id
     JOIN users u ON u.id = lm.other_user
     ORDER BY lm.last_at DESC`,
    [userId],
  );

  const totalUnread = r.rows.reduce((acc, row) => acc + (row.unread || 0), 0);
  return jsonOk({ conversations: r.rows, total_unread: totalUnread });
}
