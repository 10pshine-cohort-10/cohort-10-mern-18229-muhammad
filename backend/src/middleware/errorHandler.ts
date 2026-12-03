import { NextFunction, Request, Response } from 'express';
import { AppError, ErrorDetail } from '../utils/AppError';
import { logger } from '../utils/logger';

export interface ErrorResponseBody {
  success: false;
  message: string;
  details?: ErrorDetail[];
  stack?: string;
}

/** 404 handler for routes that don't exist. */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

const isJsonSyntaxError = (err: unknown): boolean =>
  err instanceof SyntaxError && 'body' in (err as object);

/**
 * Global exception handler. Converts any thrown error into a consistent JSON
 * response and logs it with Pino. Unknown errors are hidden behind a generic
 * message so internals never leak to the client.
 */
export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response<ErrorResponseBody>,
  // Express identifies error middleware by its 4 arguments.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  let statusCode = 500;
  let message = 'Something went wrong. Please try again later.';
  let details: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (isJsonSyntaxError(err)) {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  }

  const logPayload = {
    err,
    statusCode,
    method: req.method,
    url: req.originalUrl,
  };

  if (statusCode >= 500) {
    logger.error(logPayload, 'Unhandled server error');
  } else {
    logger.warn(logPayload, message);
  }

  const body: ErrorResponseBody = { success: false, message };
  if (details && details.length > 0) {
    body.details = details;
  }
  if (process.env.NODE_ENV === 'development' && err instanceof Error && statusCode >= 500) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
};
