import { Router } from 'express';
import {
  getRateLimitState,
  processTask,
  queueTask,
  processQueue,
  tryConsumeRateLimit,
} from '../utils/utils.js';
import { requireAuth } from '../middleware/auth.js';
import { createRequestLog } from '../services/database.js';
import { incrementMetric } from '../utils/metrics.js';

const router = Router();

router.post('/api/v1/task', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const rateLimitResult = await tryConsumeRateLimit(userId);

    res.setHeader('X-RateLimit-Limit-Second', '1');
    res.setHeader('X-RateLimit-Limit-Minute', '20');
    res.setHeader('X-RateLimit-Remaining-Second', String(rateLimitResult.remainingSecond));
    res.setHeader('X-RateLimit-Remaining-Minute', String(rateLimitResult.remainingMinute));

    if (!rateLimitResult.allowed) {
      const queuedTask = await queueTask(userId, req.requestId);
      incrementMetric('tasksQueued');
      incrementMetric('tasksDelayed');
      await createRequestLog({
        userId,
        email: req.user.email,
        endpoint: '/api/v1/task',
        method: 'POST',
        statusCode: 202,
        blocked: true,
        queued: true,
        remainingSecond: rateLimitResult.remainingSecond,
        remainingMinute: rateLimitResult.remainingMinute,
      });
      processQueue(userId).catch(() => {});

      return res.status(202).json({
        message: 'Rate limit exceeded. Task queued.',
        requestId: req.requestId,
        queued: true,
        taskId: queuedTask.taskId,
      });
    }

    const completedTask = await processTask(userId, req.requestId);
    incrementMetric('tasksAccepted');
    incrementMetric('tasksCompleted');
    await createRequestLog({
      userId,
      email: req.user.email,
      endpoint: '/api/v1/task',
      method: 'POST',
      statusCode: 200,
      blocked: false,
      queued: false,
      remainingSecond: rateLimitResult.remainingSecond,
      remainingMinute: rateLimitResult.remainingMinute,
    });

    return res.status(200).json({
      message: 'Task completed',
      requestId: req.requestId,
      queued: false,
      taskId: completedTask.taskId,
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/api/v1/tokens', requireAuth, async (req, res, next) => {
  try {
    const state = await getRateLimitState(req.user.id);
    res.status(200).json(state);
  } catch (error) {
    next(error);
  }
});

export const tasksRouter = router;
