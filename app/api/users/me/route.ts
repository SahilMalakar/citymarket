import { query } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { jsonError, jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return jsonError(401, 'Sign in required');

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError(400, 'Invalid JSON');

  const allowed: Record<string, string> = {
    name: 'name', city: 'city', bio: 'bio', avatar_url: 'avatar_url',
  };
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [k, col] of Object.entries(allowed)) {
    if (body[k] === undefined) continue;
    values.push(body[k]);
    sets.push(`${col} = $${values.length}`);
  }
  if (sets.length === 0) return jsonError(400, 'No fields to update');
  values.push(userId);

  await query(`UPDATE users SET ${sets.join(', ')} WHERE id = $${values.length}`, values);
  return jsonOk({ updated: true });
}
