import { Request, Response, NextFunction } from 'express';

/**
 * Wrap an async Express request handler to forward uncaught rejections to the error middleware.
 *
 * @param fn - Async handler function receiving (req, res, next).
 * @returns A regular Express middleware that catches promise rejections and calls `next(err)`.
 *
 * @example
 * ```typescript
 * app.get('/users', asyncHandler(async (req, res) => {
 *   const users = await db.user.findMany();
 *   res.json(users);
 * }));
 * ```
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}