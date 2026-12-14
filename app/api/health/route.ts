import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await query('SELECT 1');
    return Response.json({ status: 'ok', db: 'up' });
  } catch (err) {
    return Response.json(
      { status: 'degraded', db: 'down', error: (err as Error).message },
      { status: 503 },
    );
  }
}
