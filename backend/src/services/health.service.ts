import { IHealthRepository } from '../repositories/health.repository';
import { HealthStatus } from '../types';

export interface IHealthService {
  getHealthStatus(): Promise<HealthStatus>;
}

export class HealthService implements IHealthService {
  constructor(private readonly healthRepository: IHealthRepository) {}

  async getHealthStatus(): Promise<HealthStatus> {
    const isDbConnected = await this.healthRepository.ping();

    return {
      status: isDbConnected ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: isDbConnected ? 'connected' : 'disconnected',
    };
  }
}
