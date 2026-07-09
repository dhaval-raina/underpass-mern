import { describe, it, expect, vi, beforeAll } from 'vitest';
import express from 'express';
import request from 'supertest';

vi.mock('../config/db', () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };
  return { default: mockPrisma };
});

vi.mock('bcryptjs', () => ({
  default: {
    hash: vi.fn(() => Promise.resolve('hashed-password')),
    compare: vi.fn(() => Promise.resolve(true)),
  },
  hash: vi.fn(() => Promise.resolve('hashed-password')),
  compare: vi.fn(() => Promise.resolve(true)),
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn(() => 'mock-token'),
    verify: vi.fn(() => ({ id: 1 })),
  },
  sign: vi.fn(() => 'mock-token'),
  verify: vi.fn(() => ({ id: 1 })),
}));

import authRoutes from '../routes/auth';
import prisma from '../config/db';

const app = express();
app.use(express.json());
app.use('/api', authRoutes);

describe('POST /api/register', () => {
  it('returns 400 for missing name', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ email: 'test@test.com', password: '123456' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.name).toBeDefined();
  });

  it('returns 400 for invalid email', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Test', email: 'notanemail', password: '123456' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for short password', async () => {
    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Test', email: 'test@test.com', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for empty request body', async () => {
    const res = await request(app).post('/api/register').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 201 with valid data', async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.user.create).mockResolvedValue({
      id: 1, name: 'Test', email: 'test@test.com', role: 'Visitor', mobile_no: null,
    } as any);

    const res = await request(app)
      .post('/api/register')
      .send({ name: 'Test', email: 'test@test.com', password: '123456' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBe('mock-token');
  });
});

describe('POST /api/login', () => {
  it('returns 400 for missing email', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ password: '123456' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for invalid email format', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({ email: 'bademail', password: '123456' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('returns 400 for empty body', async () => {
    const res = await request(app).post('/api/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/me', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 for invalid token', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('Authorization', 'Bearer invalid-token');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('GET /api/logout', () => {
  it('returns 401 without token', async () => {
    const res = await request(app).get('/api/logout');
    expect(res.status).toBe(401);
  });
});