import { Router, Response } from 'express';
import { spawn, exec, execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import prisma from '../config/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

const router = Router();
/** Map of active stream keys (underpassId_cameraId) to last heartbeat timestamp. */
const activeStreams = new Map<string, number>();

const DEFAULT_FFMPEG_WIN = 'C:\\laragon\\bin\\ffmpeg.exe';
const DEFAULT_FFMPEG_WSL = '/mnt/c/laragon/bin/ffmpeg.exe';

/** Detect the FFmpeg binary path, checking env var, platform, and WSL fallback. */
function detectFfmpegPath(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  if (process.platform === 'win32') return DEFAULT_FFMPEG_WIN;
  if (fs.existsSync(DEFAULT_FFMPEG_WSL)) return DEFAULT_FFMPEG_WSL;
  return 'ffmpeg';
}

const ffmpegPath = detectFfmpegPath();
const isWslFfmpeg = ffmpegPath === DEFAULT_FFMPEG_WSL;

/**
 * Convert a Linux path to a Windows path for Windows FFmpeg running under WSL.
 * e.g. /mnt/c/foo/bar -> C:\foo\bar
 */
function toWindowsPath(linuxPath: string): string {
  if (!isWslFfmpeg) return linuxPath;
  try {
    return execSync(`wslpath -w "${linuxPath}"`, { timeout: 2000 }).toString().trim();
  } catch {
    return linuxPath;
  }
}

const STREAM_READY_TIMEOUT = 90_000;
const STREAM_READY_POLL = 500;
const MIN_SEGMENTS_BEFORE_READY = 8; // ~16s of data at hls_time=2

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

/** Get filesystem paths for stream output, PID file, and log file. */
function getStreamPaths(underpassId: number, cameraId: number) {
  const streamsDir = path.join(process.cwd(), 'public', 'streams', String(underpassId), String(cameraId));
  return {
    streamsDir,
    outputPath: path.join(streamsDir, 'output.m3u8'),
    pidFile: path.join(streamsDir, 'ffmpeg.pid'),
    logPath: path.join(streamsDir, 'ffmpeg.log'),
  };
}

/** Poll for the HLS manifest to be ready with a minimum number of segments. */
function waitForManifestReady(manifestPath: string, timeoutMs: number, intervalMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const start = Date.now();
    function check() {
      try {
        if (fs.existsSync(manifestPath) && fs.statSync(manifestPath).size > 0) {
          const content = fs.readFileSync(manifestPath, 'utf8');
          // Count the number of #EXTINF entries (each = one segment)
          const segmentCount = (content.match(/#EXTINF:/g) || []).length;
          if (segmentCount >= MIN_SEGMENTS_BEFORE_READY) {
            logger.info(`Manifest ready with ${segmentCount} segments`);
            resolve(true);
            return;
          }
        }
      } catch {}
      if (Date.now() - start > timeoutMs) {
        resolve(false);
        return;
      }
      setTimeout(check, intervalMs);
    }
    check();
  });
}

/** Read the last N lines from the FFmpeg log file. */
function readFfmpegLogTail(logPath: string, linesCount = 5): string {
  try {
    if (fs.existsSync(logPath)) {
      const content = fs.readFileSync(logPath, 'utf8').trim();
      if (!content) return 'No log output yet';
      return content.split('\n').slice(-linesCount).join('\n');
    }
  } catch {}
  return 'Could not read FFmpeg log';
}

/** Check whether a process is still alive by PID. */
function isProcessAlive(pid: number): boolean {
  try {
    if (process.platform === 'win32') {
      execSync(`tasklist /FI "PID eq ${pid}"`, { stdio: 'ignore' });
      return true;
    }
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Stop a camera stream: kill FFmpeg process and clean up stream directory. */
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
          exec(`kill -TERM ${pid}`, (err) => {
            if (err) {
              logger.warn(`SIGTERM failed for PID ${pid}: ${err.message}`);
            } else {
              setTimeout(() => {
                try {
                  if (isProcessAlive(Number(pid))) {
                    exec(`kill -9 ${pid}`, (killErr) => {
                      if (killErr) logger.warn(`SIGKILL failed for PID ${pid}: ${killErr.message}`);
                    });
                  }
                } catch {}
              }, 3000);
            }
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

/**
 * POST /start
 * Start an RTSP-to-HLS camera stream using FFmpeg.
 * Auth: authenticated
 * Body: { cameraId, userpassId|underpassId }
 * Success 200: { success, message, stream_url }
 * Errors: 400/404 if camera not found or invalid, 500 if FFmpeg fails
 */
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
    activeStreams.delete(key);

    const logStream = fs.openSync(logPath, 'a');

    logger.info(`Starting FFmpeg process for RTSP: ${rtspUrl}`);
    const ffmpegArgs = [
      '-rtsp_transport', 'tcp',
      '-fflags', '+genpts+nobuffer+flush_packets+discardcorrupt',
      '-flags', 'low_delay',
      '-err_detect', 'ignore_err',
      '-max_delay', '500000',
      '-analyzeduration', '1000000',
      '-probesize', '1000000',
      '-i', rtspUrl,
      // Video: passthrough — cameras already output H.264
      '-c:v', 'copy',
      // Audio: drop — live CCTV feeds rarely need audio and it avoids codec issues
      '-an',
      '-f', 'hls',
      '-hls_time', '2',
      '-hls_list_size', '10',
      '-hls_flags', 'delete_segments+independent_segments+append_list',
      '-hls_segment_type', 'mpegts',
      '-loglevel', 'info', // Increased loglevel to 'info' to log more details
      toWindowsPath(outputPath),
    ];

    const child = spawn(ffmpegPath, ffmpegArgs, {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    child.stdout.on('data', (data) => {
      const text = data.toString();
      try {
        fs.writeSync(logStream, text);
      } catch {}
      logger.info(`[FFmpeg PID ${child.pid} STDOUT] ${text.trim()}`);
    });

    child.stderr.on('data', (data) => {
      const text = data.toString();
      try {
        fs.writeSync(logStream, text);
      } catch {}
      // FFmpeg writes standard logs to stderr
      logger.info(`[FFmpeg PID ${child.pid} STDERR] ${text.trim()}`);
    });

    child.on('error', (err) => {
      logger.error({ cameraId, underpassId, err: err.message }, 'FFmpeg spawn failed');
      try {
        fs.writeSync(logStream, `\n[FATAL] Spawn error: ${err.message}\n`);
      } catch {}
    });

    child.on('exit', (code, signal) => {
      logger.warn({ cameraId, underpassId, exitCode: code, signal }, 'FFmpeg process exited');
      try {
        fs.closeSync(logStream);
      } catch {}
    });

    child.unref();

    let spawnedPid: number | null = null;
    if (child.pid) {
      spawnedPid = child.pid;
      fs.writeFileSync(pidFile, String(child.pid), 'utf8');
      logger.info(`FFmpeg process started with PID: ${child.pid}`);
    }

    // Wait a moment then verify the process is still alive
    await new Promise((r) => setTimeout(r, 1000));

    if (spawnedPid && !isProcessAlive(spawnedPid)) {
      const logTail = readFfmpegLogTail(logPath);
      logger.warn({ cameraId, underpassId, logTail }, 'FFmpeg exited shortly after start');
      stopCameraStream(underpassId, cameraId);
      res.status(500).json({
        success: false,
        message: 'FFmpeg exited immediately — check RTSP URL',
        ffmpeg_error: logTail || 'Process died on startup',
      });
      return;
    }

    const manifestReady = await waitForManifestReady(outputPath, STREAM_READY_TIMEOUT, STREAM_READY_POLL);

    if (!manifestReady) {
      const logTail = readFfmpegLogTail(logPath);
      logger.warn({ cameraId, underpassId, logTail }, 'Stream readiness check failed');

      stopCameraStream(underpassId, cameraId);

      res.status(500).json({
        success: false,
        message: 'Stream failed to start — camera may be offline or RTSP URL is invalid',
        ffmpeg_error: logTail,
      });
      return;
    }

    activeStreams.set(key, Date.now());

    res.json({
      success: true,
      message: 'Stream started successfully',
      stream_url: `/streams/${underpassId}/${cameraId}/output.m3u8`,
    });
  })
);

/**
 * POST /heartbeat
 * Keep a camera stream alive by updating its heartbeat timestamp.
 * Auth: authenticated
 * Body: { cameraId, userpassId|underpassId }
 * Success 200: { success, stream_alive }
 */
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

    // Check if FFmpeg process is still alive
    const { pidFile } = getStreamPaths(underpassId, cameraId);
    let processAlive = false;
    try {
      if (fs.existsSync(pidFile)) {
        const pid = Number(fs.readFileSync(pidFile, 'utf8').trim());
        processAlive = isProcessAlive(pid);
      }
    } catch {}

    if (!processAlive) {
      activeStreams.delete(key);
      res.status(200).json({
        success: true,
        stream_alive: false,
        message: 'FFmpeg process is no longer running',
      });
      return;
    }

    res.json({ success: true, stream_alive: true });
  })
);

/**
 * POST /stop
 * Stop one or more camera streams.
 * Auth: authenticated
 * Body: { cameraId?, userpassId|underpassId } or { cameraIds: number[] }
 * Success 200: { success, message }
 */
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

/**
 * GET /status/:underpassId/:cameraId
 * Get the current status of a camera stream.
 * Auth: authenticated
 * Params: underpassId, cameraId
 * Success 200: { success, data: { camera_id, underpass_id, is_streaming, ... } }
 */
router.get(
  '/status/:underpassId/:cameraId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const underpassId = Number(req.params.underpassId);
    const cameraId = Number(req.params.cameraId);

    if (!cameraId || !underpassId) {
      res.status(400).json({ success: false, message: 'Invalid underpass or camera ID' });
      return;
    }

    const key = `${underpassId}_${cameraId}`;
    const { streamsDir, outputPath, pidFile, logPath } = getStreamPaths(underpassId, cameraId);

    const isActive = activeStreams.has(key);
    const manifestExists = fs.existsSync(outputPath);
    const dirExists = fs.existsSync(streamsDir);

    let pid: number | null = null;
    let processAlive = false;

    try {
      if (fs.existsSync(pidFile)) {
        pid = Number(fs.readFileSync(pidFile, 'utf8').trim());
        processAlive = isProcessAlive(pid);
      }
    } catch {}

    // Clean up stale state if process died
    if (isActive && !processAlive) {
      activeStreams.delete(key);
    }

    const lastHeartbeat = activeStreams.get(key);

    res.json({
      success: true,
      data: {
        camera_id: cameraId,
        underpass_id: underpassId,
        is_streaming: isActive && processAlive,
        process_alive: processAlive,
        pid,
        manifest_exists: manifestExists,
        directory_exists: dirExists,
        last_heartbeat: lastHeartbeat ?? null,
        age_seconds: lastHeartbeat ? Math.floor((Date.now() - lastHeartbeat) / 1000) : null,
      },
    });
  })
);

export default router;
