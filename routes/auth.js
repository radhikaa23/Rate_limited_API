import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { requireAuth } from '../middleware/auth.js';
import { createUser, findUserByEmail } from '../services/database.js';
import { createAuthToken } from '../services/tokens.js';
import { createHttpError } from '../utils/httpErrors.js';

const router = Router();

router.post('/api/auth/signup', async (req, res, next) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      throw createHttpError(400, 'name, email, and password are required');
    }

    if (String(password).length < 6) {
      throw createHttpError(400, 'password must be at least 6 characters long');
    }

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      throw createHttpError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({ name, email, passwordHash });
    const token = createAuthToken(user);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/api/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      throw createHttpError(400, 'email and password are required');
    }

    const user = await findUserByEmail(email);
    if (!user) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      throw createHttpError(401, 'Invalid email or password');
    }

    const token = createAuthToken(user);

    res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/api/auth/me', requireAuth, async (req, res) => {
  res.status(200).json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
    },
  });
});

export const authRouter = router;
