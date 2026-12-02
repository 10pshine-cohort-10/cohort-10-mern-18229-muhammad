import { Request, Response, Router } from 'express';
import authRoutes from './authRoutes';
import noteRoutes from './noteRoutes';

const router = Router();

router.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/notes', noteRoutes);

export default router;
