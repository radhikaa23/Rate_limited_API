import test from 'node:test';
import assert from 'node:assert/strict';
process.env.SIMULATED_FAILURE_USER_IDS = 'integration-fail-user';
process.env.MAX_TASK_RETRIES = '2';
const { getRedisInstance, closeRedisConnection } = await import('../utils/redis.js');
const { getDeadLetterTasks, queueTask, processQueue, tryConsumeRateLimit } = await import('../utils/utils.js');

const integrationEnabled = process.env.RUN_REDIS_INTEGRATION_TESTS === '1';

test('Redis-backed queue flow processes one queued task when capacity opens', { skip: !integrationEnabled }, async () => {
  const redis = getRedisInstance();
  const userId = `integration-user-${Date.now()}`;

  await redis.del(`tasks:${userId}`, `queue:${userId}`, `queue_processor:${userId}`);

  try {
    const firstAttempt = await tryConsumeRateLimit(userId);
    assert.equal(firstAttempt.allowed, true);

    const queuedTask = await queueTask(userId, 'integration-request');
    const secondAttempt = await tryConsumeRateLimit(userId);
    assert.equal(secondAttempt.allowed, false);

    await new Promise((resolve) => setTimeout(resolve, 1100));
    const processed = await processQueue(userId);
    assert.equal(processed, true);

    const remaining = await redis.llen(`queue:${userId}`);
    assert.equal(remaining, 0);
    assert.equal(typeof queuedTask.taskId, 'string');
  } finally {
    await redis.del(`tasks:${userId}`, `queue:${userId}`, `queue_processor:${userId}`);
    await closeRedisConnection();
  }
});

test('Failed queued task is retried and then moved to dead letter', { skip: !integrationEnabled }, async () => {
  const redis = getRedisInstance();
  const userId = 'integration-fail-user';

  await redis.del(`tasks:${userId}`, `queue:${userId}`, `queue_processor:${userId}`, `dead_letter:${userId}`);

  try {
    await queueTask(userId, 'integration-failure-request');
    await processQueue(userId);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await processQueue(userId);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await processQueue(userId);

    const queuedRemaining = await redis.llen(`queue:${userId}`);
    assert.equal(queuedRemaining, 0);

    const deadLetterTasks = await getDeadLetterTasks(userId);
    assert.equal(deadLetterTasks.length, 1);
    assert.equal(deadLetterTasks[0].retryCount, 2);
    assert.match(deadLetterTasks[0].lastError, /Simulated task failure/);
  } finally {
    await redis.del(`tasks:${userId}`, `queue:${userId}`, `queue_processor:${userId}`, `dead_letter:${userId}`);
    await closeRedisConnection();
  }
});
