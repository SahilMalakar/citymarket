import { query } from '@/lib/db';
import { jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const r = await query<{ views: number }>(
    `UPDATE listings SET views = views + 1 WHERE id = $1 RETURNING views`,
    [params.id],
  );
  return jsonOk({ views: r.rows[0]?.views ?? 0 });
}
