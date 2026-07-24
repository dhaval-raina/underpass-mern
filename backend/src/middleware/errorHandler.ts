import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { env } from '../config/env';

/**
 * Global Express error handler.
 *
 * - Known `AppError` instances are logged as warnings and returned with their status code.
 * - Unknown errors are logged as errors and yield a 500 response.
 * - In development mode the error stack trace is included in the response body.
 * - Validation errors include per-field error details.
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    logger.warn({ statusCode: err.statusCode, message: err.message }, 'handled error');
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.name === 'ValidationError' && 'errors' in err && { errors: (err as any).errors }),
      ...(env.NODE_ENV === 'development' && { stack: err.stack }),
    });
    return;
  }

  logger.error({ err, message: err.message }, 'Unhandled error');

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}