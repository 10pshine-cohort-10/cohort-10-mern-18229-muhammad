import { NextFunction, Request, Response } from 'express';
import { requireUser } from '../middleware/authenticate';
import { authService } from '../services/authService';
import { logger } from '../utils/logger';
import { LoginInput, SignupInput, UpdateProfileInput } from '../validators/authValidators';

export const authController = {
  async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.signup(req.body as SignupInput);
      res.status(201).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body as LoginInput);
      res.status(200).json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  /**
   * JWTs are stateless, so logout is handled client-side by discarding the
   * token. This endpoint exists so the action is logged and the API is explicit.
   */
  logout(req: Request, res: Response, next: NextFunction): void {
    try {
      const user = requireUser(req);
      logger.info({ userId: user.userId }, 'User logged out');
      res.status(200).json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getProfile(requireUser(req).userId);
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.updateProfile(
        requireUser(req).userId,
        req.body as UpdateProfileInput,
      );
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },
};
