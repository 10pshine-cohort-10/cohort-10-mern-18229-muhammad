import { Request, Response, Router } from 'express';
import authRoutes from './authRoutes';

const router = Router();

router.get('/health', (_req: Request, res: Response): void => {
  res.status(200).json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);

export default router;
