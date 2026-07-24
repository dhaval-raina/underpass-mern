import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/db';
import { env } from '../config/env';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess, sendCreated, sendMessage } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

const router = Router();

/** Generates a signed JWT token for the given user ID. */
function signToken(userId: number): string {
  return jwt.sign({ id: userId }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as any });
}

/** Validates user registration request body. */
const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email format'),
  mobile_no: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['SuperAdmin', 'Municipality', 'Visitor', 'Underpass']).optional().default('Visitor'),
});

/** Validates user login request body. */
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

/**
 * POST /register
 * Register a new user account.
 * Auth: None (public)
 * Body: { name, email, mobile_no?, password, role? }
 * Success 201: { token, user }
 */
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res: Response) => {
    const { name, email, mobile_no, password, role } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(400).json({ success: false, message: 'Email already registered' });
      return;
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, mobile_no, password: hashed, role },
      select: { id: true, name: true, email: true, mobile_no: true, role: true },
    });

    const token = signToken(user.id);
    sendCreated(res, { token, user }, 'User registered successfully');
  })
);

/**
 * POST /login
 * Authenticate an existing user.
 * Auth: None (public)
 * Body: { email, password }
 * Success 200: { token, user }
 * Errors: 401 if credentials do not match
 */
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res: Response) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedError('These credentials do not match our records.');
    }

    const token = signToken(user.id);
    sendSuccess(res, {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile_no: user.mobile_no,
        role: user.role,
      },
    }, 'User logged in successfully');
  })
);

/**
 * GET /me
 * Return the currently authenticated user's profile.
 * Auth: Bearer token required
 * Success 200: user object
 */
router.get('/me', authenticate, (req: AuthRequest, res: Response): void => {
  sendSuccess(res, req.user);
});

/**
 * GET /logout
 * Logout placeholder — client should discard the token.
 * Auth: Bearer token required
 * Success 200: message
 */
router.get('/logout', authenticate, (_req: AuthRequest, res: Response): void => {
  sendMessage(res, 'User logged out successfully');
});

export default router;