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

const OTA_DIR = path.join(process.cwd(), 'public', 'ota');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(process.cwd(), 'public', 'uploads'));
  },
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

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
