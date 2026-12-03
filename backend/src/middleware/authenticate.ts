import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { AuthTokenPayload, verifyToken } from '../utils/jwt';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthTokenPayload;
  }
}

/** Requires a valid `Authorization: Bearer <token>` header. */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw AppError.unauthorized('Authentication token missing');
    }
    req.user = verifyToken(header.slice('Bearer '.length).trim());
    next();
  } catch (error) {
    next(error);
  }
};

/** Returns the authenticated user or throws — use only behind `authenticate`. */
export const requireUser = (req: Request): AuthTokenPayload => {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  return req.user;
};
