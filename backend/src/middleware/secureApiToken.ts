import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

/**
 * Middleware that validates the `x-api-key` header against the configured `SECURE_API_TOKEN`.
 *
 * Responds with 401 if the header is missing or does not match.
 */
export function verifySecureApiToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = req.headers['x-api-key'] as string;
  if (!token || token !== env.SECURE_API_TOKEN) {
    res.status(401).json({ success: false, message: 'Unauthorized. Invalid or missing API key.' });
    return;
  }
  next();
}
