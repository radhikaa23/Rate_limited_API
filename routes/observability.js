import { Router } from 'express';
import { env } from '../config/env.js';
import { getRedisInstance } from '../utils/redis.js';
import { getMetricsSnapshot } from '../utils/metrics.js';
import { getDeadLetterTasks } from '../utils/utils.js';

const router = Router();

const renderHtmlPage = ({ title, eyebrow, body, data }) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>
      :root {
        --bg: linear-gradient(135deg, #fff7ed 0%, #eff6ff 50%, #ecfeff 100%);
        --card: rgba(255,255,255,0.92);
        --ink: #172554;
        --muted: #475569;
        --accent: #0f766e;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        background: var(--bg);
        color: var(--ink);
        font-family: Georgia, "Times New Roman", serif;
      }
      main {
        max-width: 980px;
        margin: 0 auto;
        padding: 32px 20px 64px;
      }
      .card {
        background: var(--card);
        border: 1px solid rgba(23, 37, 84, 0.08);
        border-radius: 28px;
        box-shadow: 0 24px 70px rgba(15, 118, 110, 0.08);
        padding: 28px;
      }
      .eyebrow {
        display: inline-block;
        padding: 8px 12px;
        border-radius: 999px;
        background: rgba(15, 118, 110, 0.1);
        color: var(--accent);
        font: 700 13px/1 Arial, sans-serif;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }
      h1 {
        margin: 18px 0 10px;
        font-size: clamp(2.2rem, 5vw, 4rem);
        line-height: 0.95;
      }
      p {
        margin: 0 0 22px;
        color: var(--muted);
        font: 400 1.05rem/1.7 Arial, sans-serif;
      }
      pre {
        margin: 0;
        overflow: auto;
        border-radius: 18px;
        background: #0f172a;
        color: #e2e8f0;
        padding: 18px;
        font: 500 0.95rem/1.6 Consolas, monospace;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 22px;
      }
      a {
        text-decoration: none;
        border-radius: 999px;
        padding: 11px 16px;
        font: 600 0.95rem/1 Arial, sans-serif;
        border: 1px solid rgba(23, 37, 84, 0.12);
        color: var(--ink);
        background: white;
      }
    </style>
  </head>
  <body>
    <main>
      <section class="card">
        <span class="eyebrow">${eyebrow}</span>
        <h1>${title}</h1>
        <p>${body}</p>
        <div class="actions">
          <a href="/">Home</a>
          <a href="/docs">Docs</a>
          <a href="/metrics">Metrics</a>
        </div>
        <pre>${JSON.stringify(data, null, 2)}</pre>
      </section>
    </main>
  </body>
</html>`;

router.get('/health', async (_req, res, next) => {
  try {
    const redis = getRedisInstance();
    await redis.ping();
    const payload = { ok: true, backend: env.redisMode };

    return res
      .status(200)
      .type('html')
      .send(
        renderHtmlPage({
          title: 'Healthy Service',
          eyebrow: 'Health',
          body: 'The API is up and can access its configured backend.',
          data: payload,
        }),
      );
  } catch (error) {
    next(error);
  }
});

router.get('/health.json', async (_req, res, next) => {
  try {
    const redis = getRedisInstance();
    await redis.ping();
    res.status(200).json({ ok: true, backend: env.redisMode });
  } catch (error) {
    next(error);
  }
});

router.get('/ready', async (_req, res, next) => {
  try {
    const redis = getRedisInstance();
    await redis.ping();
    const payload = { ready: true, backend: env.redisMode };

    return res
      .status(200)
      .type('html')
      .send(
        renderHtmlPage({
          title: 'Ready To Serve',
          eyebrow: 'Ready',
          body: 'The API is ready to accept traffic.',
          data: payload,
        }),
      );
  } catch (error) {
    error.statusCode = 503;
    next(error);
  }
});

router.get('/ready.json', async (_req, res, next) => {
  try {
    const redis = getRedisInstance();
    await redis.ping();
    res.status(200).json({ ready: true, backend: env.redisMode });
  } catch (error) {
    error.statusCode = 503;
    next(error);
  }
});

router.get('/metrics', (_req, res) => {
  const payload = getMetricsSnapshot();

  return res
    .status(200)
    .type('html')
    .send(
      renderHtmlPage({
        title: 'Runtime Metrics',
        eyebrow: 'Metrics',
        body: 'These counters reflect request and task activity for the current process.',
        data: payload,
      }),
    );
});

router.get('/metrics.json', (_req, res) => {
  res.status(200).json(getMetricsSnapshot());
});

router.get('/api/v1/dead-letter/:userId', async (req, res, next) => {
  try {
    const tasks = await getDeadLetterTasks(req.params.userId);
    res.status(200).json({
      userId: req.params.userId,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    next(error);
  }
});

export const observabilityRouter = router;
