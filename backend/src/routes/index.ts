import { Router } from 'express';
import { authRouter } from './auth.routes';
import { eventRouter } from './event.routes';
import { healthRouter } from './health.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventRouter);

export { apiRouter };
