import { Router, Response } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from '../config/db';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendPaginated, sendMessage } from '../utils/response';
import { NotFoundError } from '../utils/errors';

const router = Router();

/** Validates user creation request body. */
const userSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email'),
  mobile_no: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['SuperAdmin', 'Underpass', 'Visitor', 'Municipality']),
  underpass_ids: z.array(z.number()).optional(),
  is_active: z.boolean().optional(),
});

/** Validates user update request body (all fields optional). */
const updateUserSchema = userSchema.partial().omit({ password: true }).extend({
  password: z.string().min(6).optional(),
});

/** Strip the password field from a user object before returning to client. */
function sanitizeUser(user: any) {
  const { password, ...rest } = user;
  return rest;
}

/**
 * GET /
 * List users with pagination, optional role/search filter.
 * Auth: authenticated
 * Query: page, limit, role, search
 * Success 200: { data: user[], page, limit, total, pages }
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const role = req.query.role as string | undefined;
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 50));
    const search = req.query.search as string | undefined;

    const where: Record<string, unknown> = { deleted_at: null };
    if (role) where.role = role;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { mobile_no: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          underpassUsers: {
            include: { underpass: { select: { id: true, underpass_name: true } } },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    const result = data.map((u) => ({
      ...sanitizeUser(u),
      underpasses: u.underpassUsers.map((uu) => uu.underpass),
    }));

    sendPaginated(res, result, { page, limit, total, pages: Math.ceil(total / limit) });
  })
);

/**
 * GET /underpass-list
 * Get a simple list of all non-deleted underpasses (id + name).
 * Auth: authenticated
 * Success 200: underpass[]
 */
router.get(
  '/underpass-list',
  authenticate,
  asyncHandler(async (_req: AuthRequest, res: Response) => {
    const underpasses = await prisma.underpass.findMany({
      where: { deleted_at: null },
      select: { id: true, underpass_name: true },
      orderBy: { underpass_name: 'asc' },
    });
    sendSuccess(res, underpasses);
  })
);

/**
 * GET /:id
 * Get a single user by ID with their associated underpasses.
 * Auth: authenticated
 * Params: id
 * Success 200: user with underpasses
 * Errors: 404 if not found
 */
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        underpassUsers: {
          include: { underpass: { select: { id: true, underpass_name: true } } },
        },
      },
    });
    if (!user || user.deleted_at) throw new NotFoundError('User not found');
    sendSuccess(res, {
      ...sanitizeUser(user),
      underpasses: user.underpassUsers.map((uu) => uu.underpass),
    });
  })
);

/**
 * POST /
 * Create a new user (SuperAdmin only).
 * Auth: SuperAdmin
 * Body: { name, email, mobile_no?, password, role, underpass_ids?, is_active? }
 * Success 201: created user with underpasses
 * Errors: 400 if email already registered
 */
router.post(
  '/',
  authenticate,
  requireRole('SuperAdmin'),
  validate(userSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { email } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const { underpass_ids, ...userData } = req.body;
    const hashed = await bcrypt.hash(userData.password, 12);

    const user = await prisma.user.create({
      data: {
        ...userData,
        password: hashed,
        underpassUsers: underpass_ids?.length
          ? { create: underpass_ids.map((id: number) => ({ underpass_id: id })) }
          : undefined,
      },
      include: {
        underpassUsers: {
          include: { underpass: { select: { id: true, underpass_name: true } } },
        },
      },
    });

    sendSuccess(res, {
      ...sanitizeUser(user),
      underpasses: user.underpassUsers.map((uu) => uu.underpass),
    }, 'User created successfully');
  })
);

/**
 * PUT /:id
 * Update an existing user (SuperAdmin only).
 * Auth: SuperAdmin
 * Params: id
 * Body: { name?, email?, mobile_no?, password?, role?, underpass_ids?, is_active? }
 * Success 200: updated user with underpasses
 * Errors: 404 if not found
 */
router.put(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  validate(updateUserSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing || existing.deleted_at) throw new NotFoundError('User not found');

    const { underpass_ids, password, ...userData } = req.body;
    const updateData: Record<string, unknown> = { ...userData };
    if (password) updateData.password = await bcrypt.hash(password, 12);

    await prisma.underpassUser.deleteMany({ where: { user_id: id } });
    if (underpass_ids?.length) {
      await prisma.underpassUser.createMany({
        data: underpass_ids.map((underpass_id: number) => ({ user_id: id, underpass_id })),
      });
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        underpassUsers: {
          include: { underpass: { select: { id: true, underpass_name: true } } },
        },
      },
    });

    sendSuccess(res, {
      ...sanitizeUser(user),
      underpasses: user.underpassUsers.map((uu) => uu.underpass),
    }, 'User updated successfully');
  })
);

/**
 * DELETE /:id
 * Soft-delete a user (SuperAdmin only).
 * Auth: SuperAdmin
 * Params: id
 * Success 200: message
 * Errors: 404 if not found
 */
router.delete(
  '/:id',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.deleted_at) throw new NotFoundError('User not found');
    await prisma.user.update({ where: { id }, data: { deleted_at: new Date() } });
    sendMessage(res, 'User deleted successfully');
  })
);

/**
 * POST /:id/toggle-active
 * Toggle a user's active/inactive status (SuperAdmin only).
 * Auth: SuperAdmin
 * Params: id
 * Success 200: { id, is_active }
 * Errors: 404 if not found
 */
router.post(
  '/:id/toggle-active',
  authenticate,
  requireRole('SuperAdmin'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = Number(req.params.id);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.deleted_at) throw new NotFoundError('User not found');
    const updated = await prisma.user.update({
      where: { id },
      data: { is_active: !user.is_active },
    });
    sendSuccess(res, { id: updated.id, is_active: updated.is_active }, 'User status toggled');
  })
);

export default router;
