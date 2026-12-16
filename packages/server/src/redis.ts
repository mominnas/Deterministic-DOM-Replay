import { Redis, type RedisOptions } from 'ioredis';
import type { ServiceHealth } from '@dom-replay/shared';

export const DEFAULT_REDIS_URL = 'redis://127.0.0.1:6379';

export function getRedisUrl(): string {
  return process.env.REDIS_URL?.trim() || DEFAULT_REDIS_URL;
}

export function createRedisClient(url = getRedisUrl(), options: RedisOptions = {}): Redis {
  const client = new Redis(url, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    enableOfflineQueue: false,
    retryStrategy: () => null,
    ...options
  });

  // Prevent unhandled error events from crashing the process when local Redis is offline.
  client.on('error', () => {
    // Health checks surface connection errors explicitly.
  });

  return client;
}

export async function checkRedisHealth(redis: Redis): Promise<ServiceHealth> {
  const start = performance.now();
  try {
    if (redis.status === 'wait' || redis.status === 'end' || redis.status === 'close') {
      await redis.connect();
    }
    const reply = await redis.ping();
    return {
      ok: reply === 'PONG',
      latencyMs: Number((performance.now() - start).toFixed(2)),
      ...(reply === 'PONG' ? {} : { error: `Unexpected PING reply: ${reply}` })
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Number((performance.now() - start).toFixed(2)),
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
