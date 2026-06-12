import { randomUUID } from 'node:crypto';
import { logger } from './logger.js';
import { getRedisInstance } from './redis.js';
import { incrementMetric } from './metrics.js';
import { env } from '../config/env.js';

const queueKey = (userId) => `queue:${userId}`;
const rateKey = (userId) => `tasks:${userId}`;
const processorLockKey = (userId) => `queue_processor:${userId}`;
const deadLetterQueueKey = (userId) => `dead_letter:${userId}`;

const consumeRateLimitLua = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local oneSecondAgo = now - 1000
local oneMinuteAgo = now - 60000
local secondLimit = tonumber(ARGV[2])
local minuteLimit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, oneMinuteAgo)

local tasksLastSecond = redis.call('ZCOUNT', key, oneSecondAgo, now)
local tasksLastMinute = redis.call('ZCOUNT', key, oneMinuteAgo, now)

if tasksLastSecond >= secondLimit or tasksLastMinute >= minuteLimit then
  return {0, tasksLastSecond, tasksLastMinute}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, 61000)

return {1, tasksLastSecond + 1, tasksLastMinute + 1}
`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const getRateLimitState = async (userId) => {
  const redis = getRedisInstance();
  const currentTime = Date.now();
  const oneSecondAgo = currentTime - 1000;
  const oneMinuteAgo = currentTime - 60000;
  const tasksLastSecond = Number(await redis.zcount(rateKey(userId), oneSecondAgo, currentTime));
  const tasksLastMinute = Number(await redis.zcount(rateKey(userId), oneMinuteAgo, currentTime));

  return {
    remainingSecond: Math.max(env.rateLimitPerSecond - tasksLastSecond, 0),
    remainingMinute: Math.max(env.rateLimitPerMinute - tasksLastMinute, 0),
  };
};

export const tryConsumeRateLimit = async (userId) => {
  const redis = getRedisInstance();
  const currentTime = Date.now();
  const member = `${currentTime}:${randomUUID()}`;

  const [allowedRaw, secondCount, minuteCount] = await redis.eval(
    consumeRateLimitLua,
    1,
    rateKey(userId),
    currentTime,
    env.rateLimitPerSecond,
    env.rateLimitPerMinute,
    member,
  );

  const allowed = Number(allowedRaw) === 1;

  return {
    allowed,
    remainingSecond: Math.max(env.rateLimitPerSecond - Number(secondCount), 0),
    remainingMinute: Math.max(env.rateLimitPerMinute - Number(minuteCount), 0),
  };
};

export const queueTask = async (userId, requestId) => {
  const redis = getRedisInstance();
  const task = {
    taskId: randomUUID(),
    userId,
    requestId,
    queuedAt: Date.now(),
    retryCount: 0,
  };

  await redis.rpush(queueKey(userId), JSON.stringify(task));
  await logger.info('Task queued', {
    userId,
    requestId,
    taskId: task.taskId,
  });

  return task;
};

export const processTask = async (userId, requestId, taskId = randomUUID()) => {
  if (env.simulatedFailureUserIds.has(userId)) {
    throw new Error(`Simulated task failure for user ${userId}`);
  }

  const entry = {
    timestamp: new Date().toISOString(),
    userId,
    requestId,
    taskId,
    status: 'completed',
  };

  await logger.info('Task processed', entry);

  return { taskId };
};

const retryQueuedTask = async (task, errorMessage) => {
  const redis = getRedisInstance();
  const retriedTask = {
    ...task,
    retryCount: (task.retryCount ?? 0) + 1,
    lastError: errorMessage,
    lastRetriedAt: Date.now(),
  };

  await redis.lpush(queueKey(task.userId), JSON.stringify(retriedTask));
  incrementMetric('tasksRetried');
  await logger.error('Task retry scheduled', {
    userId: task.userId,
    requestId: task.requestId,
    taskId: task.taskId,
    retryCount: retriedTask.retryCount,
    error: errorMessage,
  });

  return retriedTask;
};

const deadLetterTask = async (task, errorMessage) => {
  const redis = getRedisInstance();
  const deadLetterTaskPayload = {
    ...task,
    deadLetteredAt: Date.now(),
    lastError: errorMessage,
  };

  await redis.rpush(deadLetterQueueKey(task.userId), JSON.stringify(deadLetterTaskPayload));
  incrementMetric('tasksDeadLettered');
  await logger.error('Task moved to dead letter queue', {
    userId: task.userId,
    requestId: task.requestId,
    taskId: task.taskId,
    retryCount: task.retryCount ?? 0,
    error: errorMessage,
  });

  return deadLetterTaskPayload;
};

export const getDeadLetterTasks = async (userId) => {
  const redis = getRedisInstance();
  const tasks = await redis.lrange(deadLetterQueueKey(userId), 0, -1);
  return tasks.map((task) => JSON.parse(task));
};

const acquireProcessorLock = async (userId) => {
  const redis = getRedisInstance();
  const result = await redis.set(
    processorLockKey(userId),
    process.pid,
    'EX',
    env.queueProcessorLockTtlSeconds,
    'NX',
  );

  return result === 'OK';
};

const refreshProcessorLock = async (userId) => {
  const redis = getRedisInstance();
  await redis.expire(processorLockKey(userId), env.queueProcessorLockTtlSeconds);
};

const releaseProcessorLock = async (userId) => {
  const redis = getRedisInstance();
  await redis.del(processorLockKey(userId));
};

export const processQueue = async (userId) => {
  const hasLock = await acquireProcessorLock(userId);

  if (!hasLock) {
    return false;
  }

  try {
    while (true) {
      const redis = getRedisInstance();
      await refreshProcessorLock(userId);

      const nextTask = await redis.lindex(queueKey(userId), 0);
      if (!nextTask) {
        await logger.info('Queue drained', { userId, pid: process.pid });
        break;
      }

      const rateLimitResult = await tryConsumeRateLimit(userId);

      if (!rateLimitResult.allowed) {
        await sleep(env.queuePollIntervalMs);
        continue;
      }

      const dequeuedTask = await redis.lpop(queueKey(userId));
      if (!dequeuedTask) {
        continue;
      }

      const task = JSON.parse(dequeuedTask);
      try {
        await processTask(task.userId, task.requestId, task.taskId);
      } catch (error) {
        incrementMetric('taskFailures');

        if ((task.retryCount ?? 0) < env.maxTaskRetries) {
          await retryQueuedTask(task, error.message);
        } else {
          await deadLetterTask(task, error.message);
        }
      }
    }
  } catch (error) {
    await logger.error('Queue processor failed', {
      userId,
      pid: process.pid,
      error: error.message,
    });
    throw error;
  } finally {
    await releaseProcessorLock(userId);
  }

  return true;
};
