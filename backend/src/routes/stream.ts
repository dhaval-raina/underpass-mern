import { Router, Response } from 'express';
import { spawn, exec } from 'child_process';
import path from 'path';
import fs from 'fs';
import prisma from '../config/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
const activeStreams = new Map<string, number>(); // key: underpassId_cameraId -> timestamp

const ffmpegPath = process.env.FFMPEG_PATH || (process.platform === 'win32' ? 'C:\\laragon\\bin\\ffmpeg.exe' : 'ffmpeg');

// Cleanup inactive streams every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [key, lastActive] of activeStreams.entries()) {
    if (now - lastActive > 2 * 60 * 1000) { // 2 minutes timeout
      const [underpassId, cameraId] = key.split('_');
      logger.info(`Stream ${key} timed out. Stopping process...`);
      stopCameraStream(Number(underpassId), Number(cameraId));
    }
  }
}, 60000);

function getStreamPaths(underpassId: number, cameraId: number) {
  const streamsDir = path.join(process.cwd(), 'public', 'streams', String(underpassId), String(cameraId));
  return {
    streamsDir,
    outputPath: path.join(streamsDir, 'output.m3u8'),
    pidFile: path.join(streamsDir, 'ffmpeg.pid'),
    logPath: path.join(streamsDir, 'ffmpeg.log'),
  };
}

function stopCameraStream(underpassId: number, cameraId: number) {
  const key = `${underpassId}_${cameraId}`;
  activeStreams.delete(key);

  const { streamsDir, pidFile } = getStreamPaths(underpassId, cameraId);

  try {
    if (fs.existsSync(pidFile)) {
      const pid = fs.readFileSync(pidFile, 'utf8').trim();
      if (pid) {
        if (process.platform === 'win32') {
          exec(`taskkill /PID ${pid} /F /T`, (err) => {
            if (err) logger.warn(`Failed to taskkill PID ${pid}: ${err.message}`);
          });
        } else {
          exec(`kill -9 ${pid}`, (err) => {
            if (err) logger.warn(`Failed to kill PID ${pid}: ${err.message}`);
          });
        }
      }
    }
  } catch (err: any) {
    logger.error(`Error killing stream process: ${err.message}`);
  }

  // Clear directory
  try {
    if (fs.existsSync(streamsDir)) {
      fs.rmSync(streamsDir, { recursive: true, force: true });
    }
  } catch (err: any) {
    logger.warn(`Failed to clean streams dir: ${err.message}`);
  }
}

router.post(
  '/start',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const cameraId = Number(req.body.cameraId);
    const underpassId = Number(req.body.userpassId || req.body.underpassId);

    if (!cameraId || !underpassId) {
      res.status(400).json({ success: false, message: 'Invalid underpass or camera ID' });
      return;
    }

    const camera = await prisma.camera.findUnique({ where: { id: cameraId } });
    if (!camera) {
      res.status(404).json({ success: false, message: 'Camera not found' });
      return;
    }

    const rtspUrl = camera.rtsp_url;
    if (!rtspUrl || !rtspUrl.startsWith('rtsp://')) {
      res.status(400).json({ success: false, message: 'Invalid RTSP URL' });
      return;
    }

    const { streamsDir, outputPath, pidFile, logPath } = getStreamPaths(underpassId, cameraId);

    // Stop existing stream first to clean up
    stopCameraStream(underpassId, cameraId);

    fs.mkdirSync(streamsDir, { recursive: true });

    const key = `${underpassId}_${cameraId}`;
    activeStreams.set(key, Date.now());

    const logStream = fs.openSync(logPath, 'a');

    logger.info(`Starting FFmpeg process for RTSP: ${rtspUrl}`);
    const ffmpegArgs = [
      '-rtsp_transport', 'tcp',
      '-i', rtspUrl,
      '-c:v', 'copy',
      '-an',
      '-f', 'hls',
      '-hls_time', '5',
      '-hls_list_size', '3',
      '-hls_flags', 'delete_segments',
      outputPath,
    ];

    const child = spawn(ffmpegPath, ffmpegArgs, {
      detached: true,
      stdio: ['ignore', logStream, logStream],
    });

    child.unref();

    if (child.pid) {
      fs.writeFileSync(pidFile, String(child.pid), 'utf8');
      logger.info(`FFmpeg process started with PID: ${child.pid}`);
    }

    res.json({
      success: true,
      message: 'Stream started successfully',
      stream_url: `/streams/${underpassId}/${cameraId}/output.m3u8`,
    });
  })
);

router.post(
  '/heartbeat',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const cameraId = Number(req.body.cameraId);
    const underpassId = Number(req.body.userpassId || req.body.underpassId);

    if (!cameraId || !underpassId) {
      res.status(400).json({ success: false, message: 'Invalid underpass or camera ID' });
      return;
    }

    const key = `${underpassId}_${cameraId}`;
    activeStreams.set(key, Date.now());

    res.json({ success: true });
  })
);

router.post(
  '/stop',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const cameraId = Number(req.body.cameraId);
    const underpassId = Number(req.body.userpassId || req.body.underpassId);

    if (!underpassId) {
      res.status(400).json({ success: false, message: 'Invalid underpass ID' });
      return;
    }

    if (cameraId) {
      stopCameraStream(underpassId, cameraId);
    } else if (req.body.cameraIds && Array.isArray(req.body.cameraIds)) {
      for (const id of req.body.cameraIds) {
        stopCameraStream(underpassId, Number(id));
      }
    }

    res.json({ success: true, message: 'Stream stopped successfully' });
  })
);

export default router;
