import { clearSessionCookie } from '@/lib/auth';
import { jsonOk } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function POST() {
  clearSessionCookie();
  return jsonOk({ ok: true });
}
