import { findUserById } from '../services/database.js';
import { verifyAuthToken } from '../services/tokens.js';
import { createHttpError } from '../utils/httpErrors.js';

export const requireAuth = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization ?? '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw createHttpError(401, 'Authorization token is required');
    }

    const payload = verifyAuthToken(token);
    const user = await findUserById(payload.sub);

    if (!user) {
      throw createHttpError(401, 'User not found for token');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error.statusCode ? error : createHttpError(401, 'Invalid or expired token'));
  }
};
