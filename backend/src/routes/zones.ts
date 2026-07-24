import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Validates zone creation/update request body. */
const zoneSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
});

/**
 * GET /
 * List all non-deleted zones.
 * Auth: authenticated
 * Success 200: zone[]
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const zones = await prisma.zones.findMany({
      where: { deleted_at: null },
      orderBy: { created_at: 'desc' },
    });
    sendSuccess(res, zones);
  })
);

/**
 * GET /:id
 * Get a single zone by ID.
 * Auth: authenticated
 * Params: id
 * Success 200: zone
 * Errors: 404 if not found
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const zone = await prisma.zones.findUnique({ where: { id } });
    if (!zone || zone.deleted_at) throw new NotFoundError('Zone not found');
    sendSuccess(res, zone);
  })
);

/**
 * POST /
 * Create a new zone.
 * Auth: SuperAdmin
 * Body: { name }
 * Success 201: created zone
 */
router.post(
  '/',
  authenticate,
  requireRole('SuperAdmin'),
  validate(zoneSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const zone = await prisma.zones.create({ data: { name: req.body.name } });
    sendSuccess(res, zone, 'Zone created successfully');
  })
);

/**
 * PUT /:id
 * Update an existing zone name.
 * Auth: SuperAdmin
 * Params: id
 * Body: { name }
 * Success 200: updated zone
 */
router.put(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  validate(zoneSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const zone = await prisma.zones.update({
      where: { id },
      data: { name: req.body.name },
    });
    sendSuccess(res, zone, 'Zone updated successfully');
  })
);

/**
 * DELETE /:id
 * Soft-delete a zone. Fails if zone has associated wards.
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 * Errors: 400 if zone has associated wards
 */
router.delete(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const wardCount = await prisma.ward.count({ where: { zones_id: id, deleted_at: null } });
    if (wardCount > 0) {
      res.status(400).json({ success: false, message: 'Cannot delete zone with associated wards' });
      return;
    }
    await prisma.zones.update({ where: { id }, data: { deleted_at: new Date() } });
    sendMessage(res, 'Zone deleted successfully');
  })
);

export default router;
