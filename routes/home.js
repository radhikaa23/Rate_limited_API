import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Rate Limited Task API</title>
    <style>
      :root {
        --bg: linear-gradient(135deg, #f8fafc 0%, #e0f2fe 45%, #dcfce7 100%);
        --card: rgba(255, 255, 255, 0.9);
        --ink: #0f172a;
        --muted: #475569;
        --accent: #0f766e;
        --accent-2: #0369a1;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: Georgia, "Times New Roman", serif;
        background: var(--bg);
        color: var(--ink);
      }
      main {
        max-width: 960px;
        margin: 0 auto;
        padding: 48px 20px 72px;
      }
      .hero {
        background: var(--card);
        border: 1px solid rgba(15, 23, 42, 0.08);
        border-radius: 28px;
        padding: 32px;
        box-shadow: 0 20px 60px rgba(14, 116, 144, 0.12);
      }
      .badge {
        display: inline-block;
        padding: 8px 12px;
        border-radius: 999px;
        background: rgba(15, 118, 110, 0.1);
        color: var(--accent);
        font: 600 13px/1.2 Arial, sans-serif;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      h1 {
        margin: 18px 0 12px;
        font-size: clamp(2.2rem, 5vw, 4.5rem);
        line-height: 0.95;
      }
      p {
        color: var(--muted);
        font: 400 1.05rem/1.7 Arial, sans-serif;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
        margin-top: 26px;
      }
      .panel {
        padding: 18px;
        border-radius: 20px;
        background: rgba(248, 250, 252, 0.95);
        border: 1px solid rgba(15, 23, 42, 0.08);
      }
      .panel strong {
        display: block;
        margin-bottom: 8px;
        font: 700 0.95rem/1.2 Arial, sans-serif;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 28px;
      }
      a.button {
        text-decoration: none;
        border-radius: 999px;
        padding: 12px 18px;
        font: 600 0.95rem/1 Arial, sans-serif;
      }
      a.primary {
        background: var(--accent);
        color: white;
      }
      a.secondary {
        border: 1px solid rgba(3, 105, 161, 0.25);
        color: var(--accent-2);
        background: white;
      }
      code {
        background: rgba(15, 23, 42, 0.06);
        padding: 2px 6px;
        border-radius: 8px;
      }
    </style>
  </head>
  <body>
    <main>
      <section class="hero">
        <span class="badge">Working Project</span>
        <h1>Rate Limited Task API</h1>
        <p>
          Your project is running. This service accepts user tasks, rate-limits them,
          queues overflow work, and exposes docs and metrics. It is currently using
          the <code>${env.redisMode}</code> backend.
        </p>
        <div class="actions">
          <a class="button primary" href="/docs">Open API Docs</a>
          <a class="button secondary" href="/metrics">View Metrics</a>
          <a class="button secondary" href="/health">Health Check</a>
        </div>
        <div class="grid">
          <div class="panel">
            <strong>Main Endpoint</strong>
            <p><code>POST /api/v1/task</code> with a JSON body containing <code>user_id</code>.</p>
          </div>
          <div class="panel">
            <strong>Local Friendly Mode</strong>
            <p>No Redis install is required when <code>REDIS_MODE=memory</code>.</p>
          </div>
          <div class="panel">
            <strong>Production Mode</strong>
            <p>Switch to <code>REDIS_MODE=redis</code> to use a real Redis instance.</p>
          </div>
          <div class="panel">
            <strong>Raw JSON Endpoints</strong>
            <p>Use <code>/health.json</code>, <code>/ready.json</code>, and <code>/metrics.json</code> for machine-readable responses.</p>
          </div>
        </div>
      </section>
    </main>
  </body>
</html>`);
});

export const homeRouter = router;
