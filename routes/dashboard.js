import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getDashboardData } from '../services/database.js';

const router = Router();

router.get('/api/dashboard/overview', requireAuth, async (req, res, next) => {
  try {
    const dashboard = await getDashboardData(req.user.id);
    res.status(200).json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
      },
      ...dashboard,
    });
  } catch (error) {
    next(error);
  }
});

export const dashboardRouter = router;
