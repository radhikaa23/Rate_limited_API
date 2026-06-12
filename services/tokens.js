import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const createAuthToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );

export const verifyAuthToken = (token) => jwt.verify(token, env.jwtSecret);
