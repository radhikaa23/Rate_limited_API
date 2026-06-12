import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { requestContext } from './middleware/requestContext.js';
import { securityHeaders } from './middleware/security.js';
import { errorHandler } from './middleware/errorHandler.js';
import { docsRouter } from './routes/docs.js';
import { observabilityRouter } from './routes/observability.js';
import { tasksRouter } from './routes/tasks.js';

export const createApp = () => {
  const app = express();
  const clientIndexPath = path.join(env.clientDistPath, 'index.html');

  app.disable('x-powered-by');
  app.use(express.json({ limit: env.requestBodyLimit }));
  app.use(securityHeaders);
  app.use(requestContext);
  app.use(observabilityRouter);
  app.use(authRouter);
  app.use(dashboardRouter);
  app.use('/docs', docsRouter);
  app.use(tasksRouter);

  if (fs.existsSync(env.clientDistPath)) {
    app.use(express.static(env.clientDistPath));
    app.get(/^\/(?!api|docs|health|health\.json|ready|ready\.json|metrics|metrics\.json).*/, (_req, res) => {
      res.sendFile(clientIndexPath);
    });
  }

  app.use(errorHandler);

  return app;
};
