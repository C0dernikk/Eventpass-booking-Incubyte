import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { prisma } from '../repositories/prisma';
import { BookingService } from '../services/booking.service';

const bookingRouter = Router();
const bookingRepository = new PrismaBookingRepository(prisma);
const bookingService = new BookingService(bookingRepository);
const bookingController = new BookingController(bookingService);

bookingRouter.use(authenticate);

bookingRouter.get('/me', bookingController.getMyBookings);
bookingRouter.post('/:id/cancel', bookingController.cancel);

export { bookingController, bookingRouter };
