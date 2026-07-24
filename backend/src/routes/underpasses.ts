import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendPaginated, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';
import { getRoleBasedBarrierStatus, computeWaterLevel } from '../services/barrier';

const router = Router();

/** Parse and validate a numeric ID from URL params. Throws NotFoundError if invalid. */
function parseId(id: string): number {
  const num = Number(id);
  if (!/^\d+$/.test(id) || isNaN(num)) {
    throw new NotFoundError('Underpass not found');
  }
  return num;
}

/** Prisma select object for underpass queries (excludes sensitive/deleted fields). */
const underpassSelect = {
  id: true,
  underpass_name: true,
  device_id: true,
  mac_id: true,
  zone_id: true,
  zones_id: true,
  ward_id: true,
  description: true,
  address: true,
  latitude: true,
  longitude: true,
  status: true,
  percentage: true,
  barrier_status: true,
  water_status: true,
  height: true,
  closing_height: true,
  lidar_distance: true,
  underpass_status: true,
  underpass_status_updated_at: true,
  ota_status: true,
  is_calibrate_required: true,
  is_lidar: true,
  rtsp_url: true,
  manual_barrier_sms: true,
  slaves: true,
  deleted_at: true,
  created_at: true,
  updated_at: true,
} as const;

/** Validates the request body for creating/updating an underpass. All fields optional. */
const createUnderpassSchema = z.object({
  underpass_name: z.string().optional(),
  device_id: z.string().optional(),
  mac_id: z.string().optional(),
  zone_id: z.number().optional(),
  zones_id: z.number().optional(),
  ward_id: z.number().optional(),
  description: z.string().optional(),
  address: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  status: z.boolean().optional(),
  percentage: z.number().optional(),
  barrier_status: z.string().optional(),
  water_status: z.string().optional(),
  height: z.string().optional(),
  closing_height: z.string().optional(),
  lidar_distance: z.number().optional(),
  rtsp_url: z.string().optional(),
  manual_barrier_sms: z.string().optional(),
  slaves: z.any().optional(),
});

/**
 * Enrich an underpass object with resolved zone/ward names, cameras, and
 * role-based barrier status display.
 */
async function enrichUnderpass(u: any, role?: string) {
  let zone = null;
  let ward = null;
  if (u.zones_id !== null) {
    zone = await prisma.zones.findUnique({ where: { id: u.zones_id }, select: { name: true } });
  }
  if (u.ward_id !== null) {
    ward = await prisma.ward.findUnique({ where: { id: u.ward_id }, select: { name: true } });
  }
  const cameras = await prisma.camera.findMany({
    where: { underpass_id: u.id },
    select: { id: true, label: true, rtsp_url: true },
  });
  return {
    ...u,
    zones_id: u.zones_id !== null ? { _id: u.zones_id, name: zone?.name ?? null } : null,
    ward_id: u.ward_id !== null ? { _id: u.ward_id, name: ward?.name ?? null } : null,
    cameras,
    barrier_status_display: getRoleBasedBarrierStatus(
      u.barrier_status,
      u.slaves as any,
      role
    ),
  };
}

/**
 * GET /
 * List all non-deleted underpasses with enriched zone/ward info.
 * Auth: authenticated
 * Success 200: underpass[]
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const rows = await prisma.underpass.findMany({
      where: { deleted_at: null },
      select: underpassSelect,
      orderBy: { created_at: 'desc' },
    });

    const zoneIds = [...new Set(rows.map((r) => r.zones_id).filter((id): id is number => id !== null))];
    const wardIds = [...new Set(rows.map((r) => r.ward_id).filter((id): id is number => id !== null))];

    const [zones, wards] = await Promise.all([
      zoneIds.length > 0
        ? prisma.zones.findMany({ where: { id: { in: zoneIds } }, select: { id: true, name: true } })
        : Promise.resolve([]),
      wardIds.length > 0
        ? prisma.ward.findMany({ where: { id: { in: wardIds } }, select: { id: true, name: true } })
        : Promise.resolve([]),
    ]);

    const zoneMap = new Map(zones.map((z) => [z.id, z.name]));
    const wardMap = new Map(wards.map((w) => [w.id, w.name]));

    const result = rows.map((r) => ({
      ...r,
      zones_id: r.zones_id !== null ? { _id: r.zones_id, name: zoneMap.get(r.zones_id) ?? null } : null,
      ward_id: r.ward_id !== null ? { _id: r.ward_id, name: wardMap.get(r.ward_id) ?? null } : null,
      barrier_status_display: getRoleBasedBarrierStatus(
        r.barrier_status,
        r.slaves as any,
        _req.user?.role
      ),
    }));

    sendSuccess(res, result);
  })
);

/**
 * GET /:id
 * Get a single underpass by ID with full enrichment.
 * Auth: authenticated
 * Params: id
 * Success 200: underpass
 * Errors: 404 if not found
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = parseId(req.params.id);
    const u = await prisma.underpass.findUnique({
      where: { id },
      select: underpassSelect,
    });

    if (!u || u.deleted_at) {
      throw new NotFoundError('Underpass not found');
    }

    const enriched = await enrichUnderpass(u, req.user?.role);
    sendSuccess(res, enriched);
  })
);

/**
 * POST /
 * Create a new underpass.
 * Auth: SuperAdmin
 * Body: createUnderpassSchema
 * Success 201: underpass
 */
router.post(
  '/',
  authenticate,
  requireRole('SuperAdmin'),
  validate(createUnderpassSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const underpass = await prisma.underpass.create({ data: req.body });
    sendSuccess(res, underpass, 'Underpass created successfully');
  })
);

/**
 * PUT /:id
 * Update an existing underpass.
 * Auth: SuperAdmin
 * Params: id
 * Body: createUnderpassSchema (partial)
 * Success 200: updated underpass
 */
router.put(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  validate(createUnderpassSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = parseId(req.params.id);
    const underpass = await prisma.underpass.update({ where: { id }, data: req.body });
    sendSuccess(res, underpass, 'Underpass updated successfully');
  })
);

/**
 * DELETE /:id
 * Soft-delete an underpass by setting deleted_at.
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 */
router.delete(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = parseId(req.params.id);
    await prisma.underpass.update({ where: { id }, data: { deleted_at: new Date() } });
    sendMessage(res, 'Underpass deleted successfully');
  })
);

/**
 * GET /:id/history
 * Get paginated history entries for a specific underpass.
 * Auth: authenticated
 * Params: id
 * Query: page, limit, start_date, end_date
 * Success 200: { data: history[], page, limit, total, pages }
 */
router.get(
  '/:id/history',
  authenticate,
  asyncHandler(async (req, res: Response) => {
    const id = parseId(req.params.id);
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const { start_date, end_date } = req.query;

    const where: Record<string, unknown> = { u_id: id, deleted_at: null };
    if (start_date && end_date) {
      where.created_at = {
        gte: new Date(start_date as string),
        lte: new Date(end_date as string),
      };
    }

    const [data, total] = await Promise.all([
      prisma.underpassHistory.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { underpass: { select: { height: true } } },
      }),
      prisma.underpassHistory.count({ where }),
    ]);

    const enhanced = data.map((h) => ({
      ...h,
      water_level: computeWaterLevel(
        h.underpass?.height ?? undefined,
        h.lidar_distance ?? undefined,
        h.submersible_value ?? undefined
      ),
      underpass: undefined,
    }));

    sendPaginated(res, enhanced, { page, limit, total, pages: Math.ceil(total / limit) });
  })
);

/**
 * GET /error-history/list
 * Get paginated history entries filtered by water-level errors across all underpasses.
 * Auth: authenticated
 * Query: page, limit, start_date, end_date, underpass_id
 * Success 200: { data: history[], page, limit, total, pages }
 */
// GET /error-history (all underpasses, filtered by water level errors)
router.get(
  '/error-history/list',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const { start_date, end_date, underpass_id } = req.query;

    const where: Record<string, unknown> = { deleted_at: null };
    if (start_date && end_date) {
      where.created_at = { gte: new Date(start_date as string), lte: new Date(end_date as string) };
    }
    if (underpass_id) where.u_id = Number(underpass_id);

    const [data, total] = await Promise.all([
      prisma.underpassHistory.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { underpass: { select: { underpass_name: true, device_id: true, height: true } } },
      }),
      prisma.underpassHistory.count({ where }),
    ]);

    const enhanced = data.map((h) => ({
      ...h,
      underpass_name: h.underpass?.underpass_name,
      device_id: h.underpass?.device_id,
      water_level: computeWaterLevel(
        h.underpass?.height ?? undefined,
        h.lidar_distance ?? undefined,
        h.submersible_value ?? undefined
      ),
      underpass: undefined,
    }));

    sendPaginated(res, enhanced, { page, limit, total, pages: Math.ceil(total / limit) });
  })
);

/**
 * GET /:id/chart-data
 * Get resampled time-series data for charts (averaged by interval).
 * Auth: authenticated
 * Params: id
 * Query: start_date, end_date, interval (minutes, default 5)
 * Success 200: { time, avg_percentage, lidar_distance, barrier_status, submersible_value }[]
 */
// GET /:id/chart-data (resampled time-series data for charts)
router.get(
  '/:id/chart-data',
  authenticate,
  asyncHandler(async (req, res: Response) => {
    const id = parseId(req.params.id);
    const { start_date, end_date } = req.query;
    const intervalMinutes = parseInt(req.query.interval as string) || 5;

    const where: Record<string, unknown> = { u_id: id, deleted_at: null };
    if (start_date && end_date) {
      where.created_at = { gte: new Date(start_date as string), lte: new Date(end_date as string) };
    }

    const records = await prisma.underpassHistory.findMany({
      where,
      orderBy: { created_at: 'asc' },
      select: { created_at: true, percentage: true, lidar_distance: true, barrier_status: true, submersible_value: true },
    });

    const bucketMap = new Map<number, { sum: number; count: number; lidar_distance: number | null; barrier_status: string | null; submersible_value: number | null }>();
    const interval = intervalMinutes * 60 * 1000;

    for (const rec of records) {
      const timeKey = Math.floor(new Date(rec.created_at).getTime() / interval) * interval;
      const bucket = bucketMap.get(timeKey);

      if (bucket) {
        if (rec.percentage !== null) {
          bucket.sum += rec.percentage;
          bucket.count += 1;
        }
        if (rec.lidar_distance !== null) bucket.lidar_distance = rec.lidar_distance;
        if (rec.barrier_status !== null) bucket.barrier_status = rec.barrier_status;
      } else {
        bucketMap.set(timeKey, {
          sum: rec.percentage ?? 0,
          count: rec.percentage !== null ? 1 : 0,
          lidar_distance: rec.lidar_distance ?? null,
          barrier_status: rec.barrier_status ?? null,
          submersible_value: rec.submersible_value ?? null,
        });
      }
    }

    const resampled = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([time, bucket]) => ({
        time,
        avg_percentage: bucket.count > 0 ? bucket.sum / bucket.count : null,
        lidar_distance: bucket.lidar_distance,
        barrier_status: bucket.barrier_status,
        submersible_value: bucket.submersible_value,
      }));

    sendSuccess(res, resampled);
  })
);

export default router;