import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import { AppError } from './AppError';

export interface AuthTokenPayload {
  userId: number;
  email: string;
}

export const signToken = (payload: AuthTokenPayload): string => {
  const options: SignOptions = { expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, config.jwt.secret, options);
};

export const verifyToken = (token: string): AuthTokenPayload => {
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload & Partial<AuthTokenPayload>;
    if (typeof decoded.userId !== 'number' || typeof decoded.email !== 'string') {
      throw AppError.unauthorized('Invalid token payload');
    }
    return { userId: decoded.userId, email: decoded.email };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error instanceof jwt.TokenExpiredError) {
      throw AppError.unauthorized('Session expired, please log in again');
    }
    throw AppError.unauthorized('Invalid authentication token');
  }
};
