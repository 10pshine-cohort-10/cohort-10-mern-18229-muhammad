import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Parses `data` with a Zod schema, throwing a 400 AppError with field-level
 * details if it is invalid. Usable from middleware or controllers.
 */
export const parseOrThrow = <T>(schema: ZodType<T>, data: unknown): T => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    throw AppError.badRequest('Validation failed', details);
  }
  return result.data;
};

/**
 * Validates `req.body` against a Zod schema. On success the parsed (trimmed,
 * normalised) value replaces the body; on failure a 400 with field-level
 * details is forwarded to the global error handler.
 */
export const validateBody =
  <T>(schema: ZodType<T>) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = parseOrThrow(schema, req.body ?? {});
      next();
    } catch (error) {
      next(error);
    }
  };
