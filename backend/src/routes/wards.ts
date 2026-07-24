import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Validates ward creation/update request body. */
const wardSchema = z.object({
  zones_id: z.number({ required_error: 'Zone is required' }),
  name: z.string().min(1, 'Name is required').max(255),
});

/**
 * GET /
 * List all non-deleted wards with their zone names.
 * Auth: authenticated
 * Success 200: ward[] with zone_name
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const wards = await prisma.ward.findMany({
      where: { deleted_at: null },
      include: { zone: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
    });
    const result = wards.map((w) => ({
      ...w,
      zone_name: w.zone.name,
      zone: undefined,
    }));
    sendSuccess(res, result);
  })
);

/**
 * GET /by-zone/:zone_id
 * List wards filtered by zone ID.
 * Auth: authenticated
 * Params: zone_id
 * Success 200: ward[]
 */
router.get(
  '/by-zone/:zone_id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const zoneId = Number(req.params.zone_id);
    const wards = await prisma.ward.findMany({
      where: { zones_id: zoneId, deleted_at: null },
      orderBy: { name: 'asc' },
    });
    sendSuccess(res, wards);
  })
);

/**
 * GET /:id
 * Get a single ward by ID with zone name.
 * Auth: authenticated
 * Params: id
 * Success 200: ward with zone_name
 * Errors: 404 if not found
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const ward = await prisma.ward.findUnique({
      where: { id },
      include: { zone: { select: { name: true } } },
    });
    if (!ward || ward.deleted_at) throw new NotFoundError('Ward not found');
    sendSuccess(res, { ...ward, zone_name: ward.zone.name, zone: undefined });
  })
);

/**
 * POST /
 * Create a new ward.
 * Auth: SuperAdmin
 * Body: { zones_id, name }
 * Success 201: created ward
 * Errors: 404 if zone not found
 */
router.post(
  '/',
  authenticate,
  requireRole('SuperAdmin'),
  validate(wardSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const zone = await prisma.zones.findUnique({ where: { id: req.body.zones_id } });
    if (!zone || zone.deleted_at) throw new NotFoundError('Zone not found');
    const ward = await prisma.ward.create({ data: req.body });
    sendSuccess(res, ward, 'Ward created successfully');
  })
);

/**
 * PUT /:id
 * Update an existing ward.
 * Auth: SuperAdmin
 * Params: id
 * Body: { zones_id, name }
 * Success 200: updated ward
 */
router.put(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  validate(wardSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const ward = await prisma.ward.update({ where: { id }, data: req.body });
    sendSuccess(res, ward, 'Ward updated successfully');
  })
);

/**
 * DELETE /:id
 * Soft-delete a ward. Fails if ward has associated underpasses.
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 * Errors: 400 if ward has associated underpasses
 */
router.delete(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const underpassCount = await prisma.underpass.count({ where: { ward_id: id, deleted_at: null } });
    if (underpassCount > 0) {
      res.status(400).json({ success: false, message: 'Cannot delete ward with associated underpasses' });
      return;
    }
    await prisma.ward.update({ where: { id }, data: { deleted_at: new Date() } });
    sendMessage(res, 'Ward deleted successfully');
  })
);

export default router;
