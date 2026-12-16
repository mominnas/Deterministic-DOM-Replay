import { Pool, type PoolConfig } from 'pg';
import type { ServiceHealth } from '@dom-replay/shared';

export const DEFAULT_DATABASE_URL = 'postgres://postgres:postgres@localhost:5432/dom_replay';

export function getDatabaseUrl(): string {
  return process.env.DATABASE_URL?.trim() || DEFAULT_DATABASE_URL;
}

export function createPool(connectionString = getDatabaseUrl(), config: PoolConfig = {}): Pool {
  return new Pool({
    connectionString,
    connectionTimeoutMillis: 2000,
    idleTimeoutMillis: 30_000,
    max: 10,
    ...config
  });
}

export async function checkPostgresHealth(pool: Pool): Promise<ServiceHealth> {
  const start = performance.now();
  try {
    await pool.query('SELECT 1');
    return {
      ok: true,
      latencyMs: Number((performance.now() - start).toFixed(2))
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Number((performance.now() - start).toFixed(2)),
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
