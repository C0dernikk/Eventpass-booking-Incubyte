import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, authorize } from '../middlewares/auth.middleware';
import { PrismaEventRepository } from '../repositories/event.repository';
import { prisma } from '../repositories/prisma';
import { EventService } from '../services/event.service';
import { bookingController } from './booking.routes';

const eventRouter = Router();
const eventRepository = new PrismaEventRepository(prisma);
const eventService = new EventService(eventRepository);
const eventController = new EventController(eventService);

eventRouter.use(authenticate);

// Register /search before /:id so "search" is not treated as an :id param
eventRouter.get('/search', eventController.search);
eventRouter.get('/', eventController.getUpcoming);

eventRouter.post('/:id/book', bookingController.book);

eventRouter.post('/', authorize('ADMIN'), eventController.create);
eventRouter.put('/:id', authorize('ADMIN'), eventController.update);
eventRouter.delete('/:id', authorize('ADMIN'), eventController.remove);
eventRouter.post('/:id/add-seats', authorize('ADMIN'), eventController.addSeats);

export { eventRouter };
