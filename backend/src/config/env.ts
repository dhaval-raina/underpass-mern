import dotenv from 'dotenv';
dotenv.config();

/**
 * Application configuration loaded from environment variables with sensible defaults.
 */
export const env = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'fallback-secret',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SECURE_API_TOKEN: process.env.SECURE_API_TOKEN || '',
  APP_TIMEZONE: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  MANUAL_BARRIER_COUNT: parseInt(process.env.MANUAL_BARRIER_COUNT || '1', 10),
};