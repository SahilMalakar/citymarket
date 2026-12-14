import { Pool, type QueryResult, type QueryResultRow } from 'pg';

let pool: Pool | null = null;

export async function getPool(): Promise<Pool> {
  if (pool) return pool;

  pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST || 'localhost',
    // pg treats `undefined` as "no password attempt" and `''` as "empty
    // password"; trust-auth setups (default Homebrew Postgres on macOS)
    // behave the same either way.
    password: process.env.DB_PASSWORD || undefined,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'citymarket',
    max: 10,
    idleTimeoutMillis: 30_000,
  });

  pool.on('error', (err) => {
    console.error('[db] idle client error', err);
  });

  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  const p = await getPool();
  return p.query<T>(text, params as never);
}

export async function one<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<T | null> {
  const r = await query<T>(text, params);
  return r.rows[0] ?? null;
}
