import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/db';
import { env } from '../config/env';

/** Express request enriched with authenticated user info. */
export interface AuthRequest extends Request {
  /** Authenticated user details (populated by `authenticate` middleware). */
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

/**
 * Authenticate a request via JWT Bearer token.
 *
 * Reads the `Authorization` header, verifies the JWT, fetches the user
 * from the database, and attaches `req.user` if valid.
 *
 * @throws Responds with 401 if the token is missing, invalid, or the user is inactive.
 */
export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as { id: number };
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, is_active: true },
    });

    if (!user || !user.is_active) {
      res.status(401).json({ success: false, message: 'Invalid or inactive user' });
      return;
    }

    req.user = { ...user };
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Invalid token' });
  }
}

/**
 * Middleware factory that restricts access to specified roles.
 *
 * @param roles - One or more role names allowed to access the route.
 * @returns Express middleware that responds with 403 if the user's role is not included.
 *
 * @example
 * ```typescript
 * app.delete('/admin-only', authenticate, requireRole('SuperAdmin'), handler);
 * ```
 */
export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ success: false, message: 'Insufficient permissions' });
      return;
    }
    next();
  };
}