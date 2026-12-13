import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';
import { PrismaHealthRepository } from '../repositories/health.repository';
import { prisma } from '../repositories/prisma';
import { HealthService } from '../services/health.service';

const healthRouter = Router();
const healthRepository = new PrismaHealthRepository(prisma);
const healthService = new HealthService(healthRepository);
const healthController = new HealthController(healthService);

healthRouter.get('/', healthController.check);

export { healthRouter };
