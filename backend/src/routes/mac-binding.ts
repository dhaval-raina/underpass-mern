import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Validates MAC binding request body. */
const bindSchema = z.object({
  underpass_ids: z.array(z.number()).min(1, 'Select at least one underpass'),
  mac_id: z.string().min(1, 'MAC ID is required'),
});

/**
 * GET /
 * List all underpasses and MAC devices for binding UI.
 * Auth: SuperAdmin
 * Success 200: { underpasses, macdevices }
 */
router.get(
  '/',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const [underpasses, macdevices] = await Promise.all([
      prisma.underpass.findMany({
        where: { deleted_at: null },
        select: { id: true, underpass_name: true, device_id: true, mac_id: true },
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
 * POST /bind
 * Bind a MAC address to one or more underpasses.
 * Auth: SuperAdmin
 * Body: { underpass_ids: number[], mac_id: string }
 * Success 200: message
 * Errors: 400 if MAC already assigned to another underpass
 */
router.post(
  '/bind',
  authenticate,
  requireRole('SuperAdmin'),
  validate(bindSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { underpass_ids, mac_id } = req.body;

    const existing = await prisma.underpass.findFirst({
      where: { mac_id, id: { notIn: underpass_ids }, deleted_at: null },
    });
    if (existing) {
      res.status(400).json({ success: false, message: `MAC ${mac_id} is already assigned to another underpass` });
      return;
    }

    await prisma.underpass.updateMany({
      where: { id: { in: underpass_ids } },
      data: { mac_id },
    });

    await prisma.macdevice.upsert({
      where: { mac_address: mac_id },
      update: {},
      create: { mac_address: mac_id },
    });

    sendMessage(res, `MAC ${mac_id} bound to ${underpass_ids.length} underpass(es) successfully`);
  })
);

/**
 * POST /remove
 * Remove a MAC binding from an underpass or soft-delete a MAC device.
 * Auth: SuperAdmin
 * Body: { underpass_id? } or { mac_id? }
 * Success 200: message
 * Errors: 400 if neither underpass_id nor mac_id provided
 */
router.post(
  '/remove',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { underpass_id, mac_id } = req.body;

    if (underpass_id) {
      await prisma.underpass.update({
        where: { id: Number(underpass_id) },
        data: { mac_id: null },
      });
      sendMessage(res, 'MAC binding removed from underpass');
    } else if (mac_id) {
      await prisma.underpass.updateMany({
        where: { mac_id },
        data: { mac_id: null },
      });
      await prisma.macdevice.updateMany({
        where: { mac_address: mac_id },
        data: { deleted_at: new Date() },
      });
      sendMessage(res, 'MAC device removed');
    } else {
      res.status(400).json({ success: false, message: 'Provide underpass_id or mac_id' });
    }
  })
);

/**
 * DELETE /macdevice/:id
 * Soft-delete a MAC device by ID.
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 * Errors: 404 if not found
 */
router.delete(
  '/macdevice/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const device = await prisma.macdevice.findUnique({ where: { id } });
    if (!device) throw new NotFoundError('MAC device not found');
    await prisma.macdevice.update({ where: { id }, data: { deleted_at: new Date() } });
    sendMessage(res, 'MAC device deleted');
  })
);

export default router;
