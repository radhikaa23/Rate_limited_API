import 'dotenv/config';
import cluster from 'node:cluster';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './services/database.js';
import { logger } from './utils/logger.js';
import { closeRedisConnection } from './utils/redis.js';

const isExecutedDirectly = path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url);

const startWorker = async () => {
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.port, (err) => {
    if (err) {
      logger.error('Server failed to start', { error: err.message, pid: process.pid });
      process.exitCode = 1;
      return;
    }

    logger.info('Worker started', { pid: process.pid, port: env.port });
  });

  const shutdown = async (signal) => {
    logger.info('Shutting down worker', { pid: process.pid, signal });
    server.close(async () => {
      await disconnectDatabase();
      await closeRedisConnection();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

if (isExecutedDirectly) {
  if (env.enableCluster) {
    if (cluster.isPrimary) {
      logger.info('Primary process started', { pid: process.pid, workers: env.workerCount, clustered: true });

      for (let i = 0; i < env.workerCount; i += 1) {
        cluster.fork();
      }

      cluster.on('exit', (worker) => {
        logger.error('Worker exited', { pid: worker.process.pid });
        cluster.fork();
      });
    } else {
      startWorker();
    }
  } else {
    logger.info('Starting in single-process mode', { pid: process.pid, clustered: false });
    startWorker();
  }
}
