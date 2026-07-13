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

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(process.cwd(), 'public', 'uploads', 'profiles'),
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const profileSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  mobile_no: z.string().optional(),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
});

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
