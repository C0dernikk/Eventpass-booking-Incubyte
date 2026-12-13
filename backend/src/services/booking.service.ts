import { Booking } from '@prisma/client';
import { BookingWithEvent, IBookingRepository } from '../repositories/booking.repository';
import { AppError } from '../utils/AppError';

export interface IBookingService {
  bookTickets(userId: string, eventId: string, tickets: unknown): Promise<Booking>;
  getUserBookings(userId: string): Promise<BookingWithEvent[]>;
  cancelBooking(bookingId: string, userId: string): Promise<Booking>;
}

export class BookingService implements IBookingService {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: unknown): Promise<Booking> {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('tickets must be a positive integer', 400);
    }

    return this.bookingRepository.bookTicketsAtomic(userId, eventId, tickets, new Date());
  }

  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserIdWithEvent(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<Booking> {
    return this.bookingRepository.cancelBookingAtomic(bookingId, userId, new Date());
  }
}
