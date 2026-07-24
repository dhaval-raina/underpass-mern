import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { logger } from '../utils/logger';
import { verifySecureApiToken } from '../middleware/secureApiToken';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendMessage } from '../utils/response';
import { handleUnderpassUpdate, logApiCall } from '../services/underpassUpdate';

const router = Router();

/** Validates IoT device update payload. */
const updateSchema = z.object({
  device_id: z.union([z.string(), z.number()]).optional(),
  mac_id: z.string().optional(),
  percentage: z.number().optional(),
  barrier_status: z.string().optional(),
  lidar_distance: z.number().optional(),
  submersible_value: z.number().optional(),
  slaves: z.any().optional(),
  version: z.number().optional(),
});

/**
 * POST /update-underpass
 * Legacy IoT endpoint to update underpass data by device_id.
 * Auth: None (public)
 * Body: device_id, percentage?, barrier_status?, lidar_distance?, etc.
 * Success 200: { success: true }
 * Errors: 404 if device not found
 */
router.post(
  '/update-underpass',
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await handleUnderpassUpdate(data);
    if (!device) {
      logger.warn({ device_id: data.device_id }, 'IoT update-underpass: device not found');
      res.status(404).json({ success: false, message: 'Device not found' });
      return;
    }
    await logApiCall(data, { success: true });
    res.json({ success: true });
  })
);

/**
 * POST /update-underpass-new
 * IoT endpoint to update underpass data by mac_id.
 * Auth: None (public)
 * Body: mac_id, percentage?, barrier_status?, lidar_distance?, etc.
 * Success 200: { success: true, mac_id }
 * Errors: 404 if underpass not found for MAC
 */
router.post(
  '/update-underpass-new',
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await handleUnderpassUpdate(data);
    if (!device) {
      logger.warn({ mac_id: data.mac_id }, 'IoT update-underpass-new: device not found');
      res.status(404).json({ success: false, message: 'Underpass not found for this MAC' });
      return;
    }
    res.json({ success: true, mac_id: data.mac_id });
  })
);

/**
 * POST /update-underpass-new-v2
 * Authenticated IoT endpoint (API token) to update underpass data by mac_id.
 * Auth: Secure API token (header)
 * Body: mac_id, percentage?, barrier_status?, lidar_distance?, etc.
 * Success 200: { success: true, mac_id }
 * Errors: 404 if underpass not found
 */
router.post(
  '/update-underpass-new-v2',
  verifySecureApiToken,
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await handleUnderpassUpdate(data);
    if (!device) {
      logger.warn({ mac_id: data.mac_id }, 'IoT update-underpass-new-v2: device not found');
      res.status(404).json({ success: false, message: 'Underpass not found' });
      return;
    }
    res.json({ success: true, mac_id: data.mac_id });
  })
);

/**
 * POST /ota-status-update
 * IoT endpoint to update OTA/firmware status of a device.
 * Auth: None (public)
 * Body: device_id, ota_status?, barrier_status?, percentage?, etc.
 * Success 200: { success: true }
 */
router.post(
  '/ota-status-update',
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await prisma.underpass.findFirst({ where: { device_id: String(data.device_id) } });
    if (!device) {
      logger.warn({ device_id: data.device_id }, 'IoT ota-status-update: device not found');
      res.json({ success: true });
      return;
    }
    const updateData: Record<string, unknown> = {};
    if (data.ota_status !== undefined) updateData.ota_status = data.ota_status;
    updateData.ota_updated_at = new Date();
    if (data.barrier_status !== undefined) updateData.barrier_status = data.barrier_status;
    if (data.percentage !== undefined) updateData.percentage = data.percentage;

    await prisma.underpass.update({ where: { id: device.id }, data: updateData });

    await prisma.underpassHistory.create({
      data: {
        u_id: device.id,
        percentage: data.percentage,
        barrier_status: data.barrier_status,
        action: data.action,
        lidar_distance: data.lidar_distance,
        submersible_value: data.submersible_value,
        slaves: data.slaves,
        incoming_json: data,
      },
    });
    res.json({ success: true });
  })
);

/**
 * POST /calibrate-status-update
 * IoT endpoint to update calibration status of a device.
 * Auth: None (public)
 * Body: device_id, is_calibrate_required?, calibrate_data?
 * Success 200: { success: true }
 */
router.post(
  '/calibrate-status-update',
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await prisma.underpass.findFirst({ where: { device_id: String(data.device_id) } });
    if (!device) {
      logger.warn({ device_id: data.device_id }, 'IoT calibrate-status-update: device not found');
      res.json({ success: true });
      return;
    }
    await prisma.underpass.update({
      where: { id: device.id },
      data: {
        is_calibrate_required: data.is_calibrate_required ?? undefined,
        calibrate_data: data.calibrate_data ? BigInt(data.calibrate_data) : undefined,
      },
    });
    res.json({ success: true });
  })
);

/**
 * POST /lidar-calibrate-status-update
 * IoT endpoint to update LiDAR calibration status of a device.
 * Auth: None (public)
 * Body: device_id, is_lidar?, lidar_calibrate_data?
 * Success 200: { success: true }
 */
router.post(
  '/lidar-calibrate-status-update',
  asyncHandler(async (req, res: Response) => {
    const data = req.body;
    const device = await prisma.underpass.findFirst({ where: { device_id: String(data.device_id) } });
    if (!device) {
      logger.warn({ device_id: data.device_id }, 'IoT lidar-calibrate-status-update: device not found');
      res.json({ success: true });
      return;
    }
    await prisma.underpass.update({
      where: { id: device.id },
      data: {
        is_lidar: data.is_lidar ?? undefined,
        lidar_calibrate_data: data.lidar_calibrate_data ? BigInt(data.lidar_calibrate_data) : undefined,
      },
    });
    res.json({ success: true });
  })
);

/**
 * POST /update-device-mac
 * IoT endpoint to bind a MAC address to a device.
 * Auth: None (public)
 * Body: device_id, mac_id
 * Success 200: { success: true, mac_id }
 * Errors: 404 if device not found
 */
router.post(
  '/update-device-mac',
  asyncHandler(async (req, res: Response) => {
    const { device_id, mac_id } = req.body;
    const device = await prisma.underpass.findFirst({ where: { device_id: String(device_id) } });
    if (!device) {
      logger.warn({ device_id }, 'IoT update-device-mac: device not found');
      res.status(404).json({ success: false, message: 'Device not found' });
      return;
    }

    await prisma.underpass.update({ where: { id: device.id }, data: { mac_id } });
    await prisma.macdevice.upsert({
      where: { mac_address: mac_id },
      update: {},
      create: { mac_address: mac_id },
    });

    res.json({ success: true, mac_id });
  })
);

export default router;