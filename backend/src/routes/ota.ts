import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Directory where OTA firmware files are stored. */
const OTA_DIR = path.join(process.cwd(), 'public', 'ota');

/** Multer disk storage config for OTA file uploads. */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(process.cwd(), 'public', 'uploads'));
  },
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

/**
 * Multer upload middleware for OTA files.
 * Accepts .bin and .hex files up to 50 MB.
 */
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.bin' || ext === '.hex') {
      cb(null, true);
    } else {
      cb(new Error('Only .bin and .hex files are allowed'));
    }
  },
});

/**
 * GET /
 * List all underpasses and MAC devices for OTA management UI.
 * Auth: authenticated
 * Success 200: { underpasses, macdevices }
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const [underpasses, macdevices] = await Promise.all([
      prisma.underpass.findMany({
        where: { deleted_at: null },
        select: { id: true, underpass_name: true, device_id: true, mac_id: true, ota_status: true, ota_updated_at: true },
        orderBy: { underpass_name: 'asc' },
      }),
      prisma.macdevice.findMany({
        where: { deleted_at: null },
        orderBy: { created_at: 'desc' },
      }),
    ]);
    sendSuccess(res, { underpasses, macdevices });
  })
);

/**
 * POST /upload
 * Upload a firmware file (.bin/.hex) and trigger OTA update for specified devices.
 * Auth: SuperAdmin
 * Body: multipart/form-data with "file", plus device_id or mac_ids
 * Success 200: message
 */
router.post(
  '/upload',
  authenticate,
  requireRole('SuperAdmin'),
  upload.single('file'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { device_id, mac_ids } = req.body;
    const file = req.file;

    if (!file) {
      res.status(400).json({ success: false, message: 'No file uploaded' });
      return;
    }

    const targetDir = path.join(OTA_DIR, String(device_id || 'common'));
    fs.mkdirSync(targetDir, { recursive: true });
    const targetPath = path.join(targetDir, file.originalname);
    fs.copyFileSync(file.path, targetPath);

    const macIdList: string[] = mac_ids ? (Array.isArray(mac_ids) ? mac_ids : [mac_ids]) : [];

    if (macIdList.length > 0) {
      await prisma.underpass.updateMany({
        where: { mac_id: { in: macIdList } },
        data: { ota_status: 0, ota_updated_at: new Date() },
      });
    } else if (device_id) {
      await prisma.underpass.updateMany({
        where: { device_id: String(device_id) },
        data: { ota_status: 0, ota_updated_at: new Date() },
      });
    }

    sendMessage(res, 'OTA file uploaded successfully');
  })
);

/**
 * POST /reset/:id
 * Reset OTA status for a specific underpass.
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 * Errors: 404 if underpass not found
 */
router.post(
  '/reset/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const underpass = await prisma.underpass.findUnique({ where: { id } });
    if (!underpass) throw new NotFoundError('Underpass not found');
    await prisma.underpass.update({
      where: { id },
      data: { ota_status: 0, ota_updated_at: new Date() },
    });
    sendMessage(res, 'OTA status reset successfully');
  })
);

/**
 * POST /calibrate
 * Enable or disable calibration requirement for an underpass.
 * Auth: SuperAdmin
 * Body: { underpass_id, action: 'set'|'reset' }
 * Success 200: message
 * Errors: 404 if underpass not found
 */
router.post(
  '/calibrate',
  authenticate,
  requireRole('SuperAdmin'),
  validate(z.object({
    underpass_id: z.number(),
    action: z.enum(['set', 'reset']),
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { underpass_id, action } = req.body;
    const underpass = await prisma.underpass.findUnique({ where: { id: underpass_id } });
    if (!underpass) throw new NotFoundError('Underpass not found');
    await prisma.underpass.update({
      where: { id: underpass_id },
      data: { is_calibrate_required: action === 'set' ? 1 : 0 },
    });
    sendMessage(res, `Calibration ${action === 'set' ? 'enabled' : 'disabled'} successfully`);
  })
);

/**
 * POST /lidar-calibrate
 * Enable or disable LiDAR calibration for an underpass.
 * Auth: SuperAdmin
 * Body: { underpass_id, action: 'set'|'reset' }
 * Success 200: message
 * Errors: 404 if underpass not found
 */
router.post(
  '/lidar-calibrate',
  authenticate,
  requireRole('SuperAdmin'),
  validate(z.object({
    underpass_id: z.number(),
    action: z.enum(['set', 'reset']),
  })),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { underpass_id, action } = req.body;
    const underpass = await prisma.underpass.findUnique({ where: { id: underpass_id } });
    if (!underpass) throw new NotFoundError('Underpass not found');
    await prisma.underpass.update({
      where: { id: underpass_id },
      data: { is_lidar: action === 'set' ? 1 : 0 },
    });
    sendMessage(res, `LiDAR calibration ${action === 'set' ? 'enabled' : 'disabled'} successfully`);
  })
);

export default router;
