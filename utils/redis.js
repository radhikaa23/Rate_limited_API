import Redis from 'ioredis';
import { env } from '../config/env.js';
import { getMemoryStore } from './memoryStore.js';

let redisInstance;

export const getRedisInstance = () => {
  if (env.redisMode === 'memory') {
    return getMemoryStore();
  }

  if (!redisInstance) {
    redisInstance = new Redis({
      host: env.redisHost,
      port: env.redisPort,
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: () => null,
    });

    redisInstance.on('error', () => {});
  }

  return redisInstance;
};

export const closeRedisConnection = async () => {
  if (env.redisMode === 'memory') {
    return;
  }

  if (redisInstance) {
    await redisInstance.quit();
    redisInstance = undefined;
  }
};
