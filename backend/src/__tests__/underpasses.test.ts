import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';

vi.mock('../middleware/auth', () => ({
  authenticate: (req: any, _res: any, next: any) => {
    req.user = { id: 1, name: 'Admin', email: 'admin@test.com', role: 'SuperAdmin' };
    next();
  },
  requireRole: (..._roles: string[]) => (req: any, _res: any, next: any) => next(),
  AuthRequest: {} as any,
}));

vi.mock('../config/db', () => ({
  default: {
    $connect: vi.fn(),
    underpass: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    zones: { findMany: vi.fn(), findUnique: vi.fn() },
    ward: { findMany: vi.fn(), findUnique: vi.fn() },
    underpassHistory: { findMany: vi.fn(), count: vi.fn() },
    camera: { findMany: vi.fn() },
  },
}));

vi.mock('../config/env', () => ({
  env: { JWT_SECRET: 'test-secret', JWT_EXPIRES_IN: '7d', SECURE_API_TOKEN: 'test-token', APP_TIMEZONE: 'UTC', MANUAL_BARRIER_COUNT: 1, NODE_ENV: 'test' },
}));

import underpassRoutes from '../routes/underpasses';
import { errorHandler } from '../middleware/errorHandler';
import prisma from '../config/db';

const app = express();
app.use(express.json());
app.use('/api/underpasses', underpassRoutes);
app.use(errorHandler);

describe('GET /api/underpasses', () => {
  it('returns empty array', async () => {
    vi.mocked(prisma.underpass.findMany).mockResolvedValue([]);
    const res = await request(app).get('/api/underpasses');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
  });

  it('returns underpass list', async () => {
    vi.mocked(prisma.underpass.findMany).mockResolvedValue([{
      id: 1, underpass_name: 'Test', device_id: 'D1', zones_id: null, ward_id: null,
      barrier_status: '1', slaves: null, deleted_at: null, underpass_status: 1,
      created_at: new Date(), updated_at: new Date(),
      status: true, mac_id: null, percentage: null, lidar_distance: null, height: null, closing_height: null, water_status: null, rtsp_url: null, zone_id: null, description: null, address: null, latitude: null, longitude: null, ota_status: null, is_calibrate_required: null, is_lidar: null, ota_updated_at: null, submersible_updated_at: null, lidar_updated_at: null, underpass_status_updated_at: null, manual_barrier_sms: null, calibrate_data: null, lidar_calibrate_data: null,
    }]);
    const res = await request(app).get('/api/underpasses');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });
});

describe('GET /api/underpasses/:id', () => {
  it('returns 404 for non-existent', async () => {
    vi.mocked(prisma.underpass.findUnique).mockResolvedValue(null);
    const res = await request(app).get('/api/underpasses/999');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('returns underpass data', async () => {
    vi.mocked(prisma.underpass.findUnique).mockResolvedValue({
      id: 1, underpass_name: 'Test', deleted_at: null, zones_id: null, ward_id: null,
      barrier_status: null, slaves: null, underpass_status: 1,
    } as any);
    vi.mocked(prisma.camera.findMany).mockResolvedValue([]);
    const res = await request(app).get('/api/underpasses/1');
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(1);
  });
});

describe('POST /api/underpasses', () => {
  it('creates underpass', async () => {
    vi.mocked(prisma.underpass.create).mockResolvedValue({ id: 2, underpass_name: 'New' } as any);
    const res = await request(app).post('/api/underpasses').send({ underpass_name: 'New' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('DELETE /api/underpasses/:id', () => {
  it('soft-deletes underpass', async () => {
    vi.mocked(prisma.underpass.update).mockResolvedValue({ id: 1 } as any);
    const res = await request(app).delete('/api/underpasses/1');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('GET /api/underpasses/:id/history', () => {
  it('returns paginated history', async () => {
    vi.mocked(prisma.underpassHistory.findMany).mockResolvedValue([]);
    vi.mocked(prisma.underpassHistory.count).mockResolvedValue(0);
    const res = await request(app).get('/api/underpasses/1/history');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('returns paginated history with correct computed water level', async () => {
    vi.mocked(prisma.underpassHistory.findMany).mockResolvedValue([
      {
        id: 1,
        u_id: 1,
        percentage: 50,
        barrier_status: '1',
        lidar_distance: 30,
        submersible_value: 30,
        version: 1,
        action: null,
        water_status: 'Normal',
        slaves: null,
        incoming_json: null,
        deleted_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        underpass: { height: '100' },
      } as any,
    ]);
    vi.mocked(prisma.underpassHistory.count).mockResolvedValue(1);

    const res = await request(app).get('/api/underpasses/1/history');
    expect(res.status).toBe(200);
    expect(res.body.data[0].water_level).toBe(70); // height (100) - lidar_distance (30) = 70
  });
});