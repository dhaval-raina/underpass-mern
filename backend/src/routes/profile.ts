import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import prisma from '../config/db';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendMessage } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

const router = Router();

/**
 * Multer upload config for profile avatars.
 * Destination: public/uploads/profiles
 * File size limit: 2 MB
 */
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(process.cwd(), 'public', 'uploads', 'profiles'),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
});

/** Validates profile update request body. */
const profileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  mobile_no: z.string().optional(),
});

/** Validates change password request body. */
const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

/**
 * GET /
 * Get the authenticated user's profile.
 * Auth: Bearer token required
 * Success 200: user object (id, name, email, mobile_no, role, profile_image, is_active, created_at)
 */
router.get(
  '/',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, name: true, email: true, mobile_no: true, role: true, profile_image: true, is_active: true, created_at: true },
    });
    sendSuccess(res, user);
  })
);

/**
 * PUT /
 * Update the authenticated user's profile (name, mobile_no).
 * Auth: Bearer token required
 * Body: { name?, mobile_no? }
 * Success 200: updated user object
 */
router.put(
  '/',
  authenticate,
  validate(profileSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const data: Record<string, unknown> = {};
    if (req.body.name) data.name = req.body.name;
    if (req.body.mobile_no !== undefined) data.mobile_no = req.body.mobile_no || null;

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: { id: true, name: true, email: true, mobile_no: true, role: true, profile_image: true },
    });
    sendSuccess(res, user, 'Profile updated successfully');
  })
);

/**
 * POST /avatar
 * Upload a profile avatar image.
 * Auth: Bearer token required
 * Body: multipart/form-data with "avatar" file
 * Success 200: { profile_image }
 * Errors: 400 if no file uploaded
 */
router.post(
  '/avatar',
  authenticate,
  upload.single('avatar'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No file uploaded' });
      return;
    }
    const profileImage = `/uploads/profiles/${req.file.filename}`;
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { profile_image: profileImage },
    });
    sendSuccess(res, { profile_image: profileImage }, 'Avatar updated');
  })
);

/**
 * POST /change-password
 * Change the authenticated user's password.
 * Auth: Bearer token required
 * Body: { current_password, new_password }
 * Success 200: message
 * Errors: 400 if current password is incorrect
 */
router.post(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new UnauthorizedError('User not found');

    const valid = await bcrypt.compare(req.body.current_password, user.password);
    if (!valid) {
      res.status(400).json({ success: false, message: 'Current password is incorrect' });
      return;
    }

    const hashed = await bcrypt.hash(req.body.new_password, 12);
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { password: hashed },
    });
    sendMessage(res, 'Password changed successfully');
  })
);

export default router;
