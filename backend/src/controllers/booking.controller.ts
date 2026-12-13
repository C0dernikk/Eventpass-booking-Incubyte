import { NextFunction, Request, Response } from 'express';
import { IBookingService } from '../services/booking.service';

export class BookingController {
  constructor(private readonly bookingService: IBookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const booking = await this.bookingService.bookTickets(
        req.user!.userId,
        req.params.id as string,
        req.body?.tickets,
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  };

  getMyBookings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bookings = await this.bookingService.getUserBookings(req.user!.userId);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const booking = await this.bookingService.cancelBooking(
        req.params.id as string,
        req.user!.userId,
      );
      res.status(200).json(booking);
    } catch (error) {
      next(error);
    }
  };
}
