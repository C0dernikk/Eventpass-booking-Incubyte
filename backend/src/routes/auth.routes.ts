import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { prisma } from '../repositories/prisma';
import { PrismaUserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';

const authRouter = Router();
const userRepository = new PrismaUserRepository(prisma);
const authService = new AuthService(userRepository);
const authController = new AuthController(authService);

authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);

export { authRouter };
