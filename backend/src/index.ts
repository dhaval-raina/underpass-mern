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
import { checkUnderpassStatuses } from './services/underpassStatus';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  logger.debug({ method: req.method, url: req.url }, 'incoming request');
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