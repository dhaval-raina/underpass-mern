import pino from 'pino';
import { env } from '../config/env';

/**
 * Application-wide Pino logger instance.
 *
 * - Logs at `info` level in production, `debug` in non-production.
 * - Uses `pino-pretty` for readable console output outside production.
 * - Redacts sensitive fields (Authorization headers, tokens, passwords).
 */
export const logger = pino({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  transport: env.NODE_ENV !== 'production'
    ? { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } }
    : undefined,
  redact: ['req.headers.authorization', 'req.body.token', 'req.body.password'],
});