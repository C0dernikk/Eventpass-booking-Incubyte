import { NextFunction, Request, Response } from 'express';
import { IHealthService } from '../services/health.service';

export class HealthController {
  constructor(private readonly healthService: IHealthService) {}

  check = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const health = await this.healthService.getHealthStatus();
      const statusCode = health.status === 'ok' ? 200 : 503;
      res.status(statusCode).json(health);
    } catch (error) {
      next(error);
    }
  };
}
