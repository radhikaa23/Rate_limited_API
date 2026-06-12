import os from 'node:os';
import path from 'node:path';

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined) {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: toNumber(process.env.PORT, 5000),
  redisMode: process.env.REDIS_MODE ?? 'memory',
  redisHost: process.env.REDIS_HOST ?? '127.0.0.1',
  redisPort: toNumber(process.env.REDIS_PORT, 6379),
  databaseMode: process.env.DATABASE_MODE ?? 'memory',
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/rate_limited_api',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  rateLimitPerSecond: toNumber(process.env.RATE_LIMIT_PER_SECOND, 1),
  rateLimitPerMinute: toNumber(process.env.RATE_LIMIT_PER_MINUTE, 20),
  queuePollIntervalMs: toNumber(process.env.QUEUE_POLL_INTERVAL_MS, 1000),
  queueProcessorLockTtlSeconds: toNumber(process.env.QUEUE_PROCESSOR_LOCK_TTL_SECONDS, 30),
  maxTaskRetries: toNumber(process.env.MAX_TASK_RETRIES, 3),
  requestBodyLimit: process.env.REQUEST_BODY_LIMIT ?? '50kb',
  enableCluster: toBoolean(process.env.ENABLE_CLUSTER, false),
  workerCount: toNumber(
    process.env.WORKER_COUNT,
    Math.max(1, Math.min(2, os.availableParallelism?.() ?? os.cpus().length)),
  ),
  simulatedFailureUserIds: new Set(
    String(process.env.SIMULATED_FAILURE_USER_IDS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  ),
  clientDistPath: path.join(process.cwd(), 'client', 'dist'),
};
