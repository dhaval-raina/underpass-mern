import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import cron from 'node-cron';
import prisma from './config/db';
import { env } from './config/env';
import { logger } from './utils/logger';
import authRoutes from './routes/auth';
import iotRoutes from './routes/iot';
import barrierRoutes from './routes/barrier';
import underpassRoutes from './routes/underpasses';
import zoneRoutes from './routes/zones';
import wardRoutes from './routes/wards';
import userMgmtRoutes from './routes/users';
import macBindingRoutes from './routes/mac-binding';
import otaRoutes from './routes/ota';
import profileRoutes from './routes/profile';
import streamRoutes from './routes/stream';
import path from 'path';
import { checkUnderpassStatuses } from './services/underpassStatus';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(cors());

app.use('/streams', express.static(path.join(process.cwd(), 'public', 'streams'), {
  setHeaders(res, filePath) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    if (filePath.endsWith('.ts')) {
      res.setHeader('Content-Type', 'video/mp2t');
    } else if (filePath.endsWith('.m3u8')) {
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    }
  },
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  const start = Date.now();
  logger.debug({ method: req.method, url: req.url }, 'incoming request');
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (duration > 5000) {
      logger.warn(
        {
          method: req.method,
          url: req.originalUrl,
          query: req.query,
          status: res.statusCode,
          durationMs: duration,
        },
        `slow request (${duration}ms)`
      );
    }
  });
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: 'Too many attempts, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/login', authLimiter);
app.use('/api/register', authLimiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api', authRoutes);
app.use('/', iotRoutes);
app.use('/', barrierRoutes);
app.use('/api/underpasses', underpassRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/wards', wardRoutes);
app.use('/api/users', userMgmtRoutes);
app.use('/api/mac-binding', macBindingRoutes);
app.use('/api/ota', otaRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/stream', streamRoutes);

app.use(errorHandler);

async function start() {
  try {
    await prisma.$connect();
    logger.info('Database connected');

    cron.schedule('* * * * *', () => {
      checkUnderpassStatuses().catch((err) => logger.error(err, 'status check failed'));
    });

    app.listen(env.PORT, () => {
      logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Server started');
    });
  } catch (error) {
    logger.error(error, 'Failed to start server');
    process.exit(1);
  }
}

start();