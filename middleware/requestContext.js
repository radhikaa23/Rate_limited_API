import { randomUUID } from 'node:crypto';
import { incrementMetric } from '../utils/metrics.js';

export const requestContext = (req, res, next) => {
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  incrementMetric('requestsTotal');
  next();
};
