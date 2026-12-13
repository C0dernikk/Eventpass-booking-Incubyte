import request from 'supertest';
import { app } from '../src/app';
import { IHealthRepository } from '../src/repositories/health.repository';
import { prisma } from '../src/repositories/prisma';
import { HealthService } from '../src/services/health.service';

describe('Health Check', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('HealthService (Unit)', () => {
    it('returns ok status when database ping succeeds', async () => {
      const mockRepo: IHealthRepository = {
        ping: jest.fn().mockResolvedValue(true),
      };
      const service = new HealthService(mockRepo);

      const result = await service.getHealthStatus();

      expect(result.status).toBe('ok');
      expect(result.database).toBe('connected');
      expect(typeof result.uptime).toBe('number');
      expect(typeof result.timestamp).toBe('string');
      expect(mockRepo.ping).toHaveBeenCalledTimes(1);
    });

    it('returns degraded status when database ping fails', async () => {
      const mockRepo: IHealthRepository = {
        ping: jest.fn().mockResolvedValue(false),
      };
      const service = new HealthService(mockRepo);

      const result = await service.getHealthStatus();

      expect(result.status).toBe('degraded');
      expect(result.database).toBe('disconnected');
    });
  });

  describe('GET /api/health (Integration)', () => {
    it('responds with 200 and connected database status', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: 'ok',
        database: 'connected',
      });
      expect(typeof response.body.timestamp).toBe('string');
      expect(typeof response.body.uptime).toBe('number');
    });

    it('responds with 404 for unknown routes', async () => {
      const response = await request(app).get('/api/non-existent');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({
        status: 'error',
      });
    });
  });
});
