import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import type { Redis } from 'ioredis';
import type { HealthResponse } from '@dom-replay/shared';
import { checkPostgresHealth, createPool } from './db.js';
import { checkRedisHealth, createRedisClient } from './redis.js';

export interface ServerDependencies {
  pool?: Pool;
  redis?: Redis;
}

export function buildServer(deps: ServerDependencies = {}): {
  app: FastifyInstance;
  pool: Pool;
  redis: Redis;
} {
  const pool = deps.pool ?? createPool();
  const redis = deps.redis ?? createRedisClient();

  const app = Fastify({
    logger: true
  });

  app.get('/health', async (_request, reply) => {
    const [postgres, redisHealth] = await Promise.all([
      checkPostgresHealth(pool),
      checkRedisHealth(redis)
    ]);

    const allHealthy = postgres.ok && redisHealth.ok;
    const payload: HealthResponse = {
      status: allHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        postgres,
        redis: redisHealth
      }
    };

    return reply.code(allHealthy ? 200 : 503).send(payload);
  });

  const notImplemented = (resource: string, milestone: string) => async (_request: unknown, reply: { code: (code: number) => { send: (body: unknown) => unknown } }) =>
    reply.code(501).send({
      error: 'Not Implemented',
      resource,
      message: `${resource} endpoint is scaffolded and scheduled for ${milestone}.`
    });

  app.get('/api/sessions', notImplemented('/api/sessions', 'Milestone 1 (Recorder & Ingestion)'));
  app.post('/api/sessions', notImplemented('/api/sessions', 'Milestone 1 (Recorder & Ingestion)'));
  app.get('/api/sessions/:id', notImplemented('/api/sessions/:id', 'Milestone 1 (Recorder & Ingestion)'));

  app.get('/api/diffs', notImplemented('/api/diffs', 'Milestone 3 (Visual Diff Engine)'));
  app.post('/api/diffs', notImplemented('/api/diffs', 'Milestone 3 (Visual Diff Engine)'));
  app.get('/api/diffs/:id', notImplemented('/api/diffs/:id', 'Milestone 3 (Visual Diff Engine)'));

  app.addHook('onClose', async () => {
    await Promise.allSettled([
      pool.end(),
      redis.status === 'ready' || redis.status === 'connect' ? redis.quit() : Promise.resolve()
    ]);
    redis.disconnect();
  });

  return { app, pool, redis };
}

const __filename = fileURLToPath(import.meta.url);
const isMain =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]!) === path.resolve(__filename);

if (isMain) {
  const port = Number(process.env.PORT ?? 4000);
  const host = process.env.HOST ?? '127.0.0.1';
  const { app } = buildServer();

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'Shutting down server');
    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });

  app.listen({ port, host }).catch((err) => {
    app.log.error(err, 'Failed to start server');
    process.exit(1);
  });
}
