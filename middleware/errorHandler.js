import { logger } from '../utils/logger.js';
import { incrementMetric } from '../utils/metrics.js';

export const errorHandler = (err, req, res, _next) => {
  incrementMetric('requestErrors');

  logger.error('Unhandled request error', {
    requestId: req.requestId,
    path: req.path,
    method: req.method,
    error: err.message,
  });

  res.status(err.statusCode ?? 500).json({
    error: err.message || 'Internal Server Error',
    requestId: req.requestId,
  });
};
