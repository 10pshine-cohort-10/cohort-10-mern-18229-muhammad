import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Validates `req.body` against a Zod schema. On success the parsed (trimmed,
 * normalised) value replaces the body; on failure a 400 with field-level
 * details is forwarded to the global error handler.
 */
export const validateBody =
  <T>(schema: ZodType<T>) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      }));
      next(AppError.badRequest('Validation failed', details));
      return;
    }
    req.body = result.data;
    next();
  };
