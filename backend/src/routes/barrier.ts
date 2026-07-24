import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { env } from '../config/env';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Validates the request body for changing barrier state. */
const changeBarrierSchema = z.object({
  underpass_id: z.union([z.number(), z.string()]).optional(),
  device_id: z.union([z.number(), z.string()]),
  action: z.enum(['up', 'down']),
});

/**
 * GET /get-barrier-status/:device_id
 * IoT-facing endpoint: returns pending barrier action and device status by numeric device_id.
 * Auth: None (public)
 * Params: device_id
 * Success 200: { device_id, action, ota_status?, is_calibrate_required?, is_lidar? }
 */
router.get(
  '/get-barrier-status/:device_id',
  asyncHandler(async (req, res: Response) => {
    const deviceId = Number(req.params.device_id);

    const control = await prisma.barrierManualControl.findFirst({
      where: { device_id: deviceId, count: { lt: env.MANUAL_BARRIER_COUNT } },
      orderBy: { created_at: 'desc' },
    });

    const underpass = await prisma.underpass.findFirst({
      where: { device_id: String(deviceId) },
      select: { ota_status: true, is_calibrate_required: true, is_lidar: true },
    });

    if (control) {
      await prisma.barrierManualControl.update({
        where: { id: control.id },
        data: { count: control.count + 1 },
      });
    }

    res.json({
      device_id: deviceId,
      action: control?.action || null,
      ...(underpass || {}),
    });
  })
);

/**
 * GET /get-barrier-status-new/:mac_id
 * IoT-facing endpoint: returns pending barrier action and device status by MAC ID.
 * Auth: None (public)
 * Params: mac_id
 * Success 200: { device_id, action, is_ota, is_calibrate, is_lidar }
 * Errors: 404 if underpass not found
 */
router.get(
  '/get-barrier-status-new/:mac_id',
  asyncHandler(async (req, res: Response) => {
    const { mac_id } = req.params;
    const underpass = await prisma.underpass.findFirst({
      where: { mac_id },
      select: { mac_id: true, device_id: true, ota_status: true, is_calibrate_required: true, is_lidar: true },
    });

    if (!underpass) {
      throw new NotFoundError('Underpass not found');
    }

    const deviceId = Number(underpass.device_id);
    const control = await prisma.barrierManualControl.findFirst({
      where: { device_id: deviceId, count: { lt: env.MANUAL_BARRIER_COUNT } },
      orderBy: { created_at: 'desc' },
    });

    if (control) {
      await prisma.barrierManualControl.update({
        where: { id: control.id },
        data: { count: control.count + 1 },
      });
    }

    res.json({
      device_id: underpass.mac_id,
      action: control?.action || null,
      is_ota: underpass.ota_status,
      is_calibrate: underpass.is_calibrate_required,
      is_lidar: underpass.is_lidar,
    });
  })
);

/**
 * GET /get-manual-barrier-status/:mac_id
 * IoT-facing endpoint: returns manual barrier action (without consuming it) and device status by MAC ID.
 * Auth: None (public)
 * Params: mac_id
 * Success 200: { device_id, action, is_ota, is_calibrate, is_lidar }
 * Errors: 404 if underpass not found
 */
router.get(
  '/get-manual-barrier-status/:mac_id',
  asyncHandler(async (req, res: Response) => {
    const { mac_id } = req.params;
    const underpass = await prisma.underpass.findFirst({
      where: { mac_id },
      select: { mac_id: true, device_id: true, ota_status: true, is_calibrate_required: true, is_lidar: true },
    });

    if (!underpass) {
      throw new NotFoundError('Underpass not found');
    }

    const deviceId = Number(underpass.device_id);
    const control = await prisma.barrierManualControl.findFirst({
      where: { device_id: deviceId, count: { lt: env.MANUAL_BARRIER_COUNT } },
      orderBy: { created_at: 'desc' },
      select: { action: true },
    });

    res.json({
      device_id: underpass.mac_id,
      action: control?.action || null,
      is_ota: underpass.ota_status,
      is_calibrate: underpass.is_calibrate_required,
      is_lidar: underpass.is_lidar,
    });
  })
);

/**
 * POST /clear-manual-barrier-status
 * IoT-facing endpoint: increment consumption count for a manual barrier action.
 * Auth: None (public)
 * Body: { mac_id, action }
 * Success 200: { success, message, device_id, is_ota, is_calibrate, is_lidar }
 */
router.post(
  '/clear-manual-barrier-status',
  asyncHandler(async (req, res: Response) => {
    const { mac_id, action } = req.body;
    const underpass = await prisma.underpass.findFirst({
      where: { mac_id },
      select: { mac_id: true, device_id: true, ota_status: true, is_calibrate_required: true, is_lidar: true },
    });

    if (!underpass) {
      throw new NotFoundError('Underpass not found');
    }

    const deviceId = Number(underpass.device_id);
    const data = await prisma.barrierManualControl.findFirst({
      where: { device_id: deviceId, count: { lt: env.MANUAL_BARRIER_COUNT }, action },
      orderBy: { created_at: 'desc' },
    });

    if (data) {
      await prisma.barrierManualControl.update({
        where: { id: data.id },
        data: { count: data.count + 1 },
      });
    }

    res.json({
      success: true,
      message: data ? 'Barrier count incremented successfully.' : 'No matching entry found.',
      device_id: underpass.mac_id,
      is_ota: underpass.ota_status,
      is_calibrate: underpass.is_calibrate_required,
      is_lidar: underpass.is_lidar,
    });
  })
);

/**
 * POST /change-barrier
 * Create a manual barrier control command (up/down).
 * Auth: authenticated
 * Body: { underpass_id?, device_id, action: 'up'|'down' }
 * Success 200: message
 */
router.post(
  '/change-barrier',
  authenticate,
  validate(changeBarrierSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { device_id, action, underpass_id } = req.body;

    await prisma.barrierManualControl.create({
      data: {
        device_id: Number(device_id),
        underpass_id: underpass_id ? Number(underpass_id) : undefined,
        action,
        user_id: Number(req.user!.id),
        count: 0,
      },
    });

    sendMessage(res, `Barrier ${action} command sent`);
  })
);

export default router;