import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

/**
 * Middleware factory that validates `req.body` against a Zod schema.
 *
 * On failure, responds with 400 and per-field error messages.
 * On success, replaces `req.body` with the parsed (and transformed) data.
 *
 * @param schema - Zod schema to validate the request body.
 * @returns Express middleware.
 *
 * @example
 * ```typescript
 * app.post('/users', validate(createUserSchema), handler);
 * ```
 */
export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const zodErr = result.error as ZodError;
      const errors: Record<string, string[]> = {};
      for (const issue of zodErr.issues) {
        const path = issue.path.join('.') || '_root';
        if (!errors[path]) errors[path] = [];
        errors[path].push(issue.message);
      }
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
      return;
    }
    req.body = result.data;
    next();
  };
}

/**
 * Middleware factory that validates `req.params` against a Zod schema.
 *
 * On failure, responds with 400 and per-field error messages.
 * On success, replaces `req.params` with the parsed data.
 *
 * @param schema - Zod schema to validate route parameters.
 * @returns Express middleware.
 */
export function validateParams(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const zodErr = result.error as ZodError;
      const errors: Record<string, string[]> = {};
      for (const issue of zodErr.issues) {
        const path = issue.path.join('.') || '_root';
        if (!errors[path]) errors[path] = [];
        errors[path].push(issue.message);
      }
      res.status(400).json({
        success: false,
        message: 'Invalid parameters',
        errors,
      });
      return;
    }
    req.params = result.data;
    next();
  };
}

/**
 * Middleware factory that validates `req.query` against a Zod schema.
 *
 * On failure, responds with 400 and per-field error messages.
 * On success, replaces `req.query` with the parsed data.
 *
 * @param schema - Zod schema to validate query parameters.
 * @returns Express middleware.
 */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const zodErr = result.error as ZodError;
      const errors: Record<string, string[]> = {};
      for (const issue of zodErr.issues) {
        const path = issue.path.join('.') || '_root';
        if (!errors[path]) errors[path] = [];
        errors[path].push(issue.message);
      }
      res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        errors,
      });
      return;
    }
    req.query = result.data;
    next();
  };
}