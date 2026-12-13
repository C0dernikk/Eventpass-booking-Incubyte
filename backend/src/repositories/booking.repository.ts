import { Booking, Event, PrismaClient } from '@prisma/client';
import { AppError } from '../utils/AppError';

export type BookingWithEvent = Booking & { event: Event };

export interface IBookingRepository {
  bookTicketsAtomic(userId: string, eventId: string, tickets: number, now: Date): Promise<Booking>;
  findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingAtomic(bookingId: string, userId: string, now: Date): Promise<Booking>;
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly db: PrismaClient) {}

  async bookTicketsAtomic(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<Booking> {
    return this.db.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime <= now) {
        throw new AppError('Cannot book tickets for an event that has already started or passed', 400);
      }

      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        throw new AppError('Not enough seats available for this event', 400);
      }

      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'CONFIRMED',
        },
      });
    });
  }

  async findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]> {
    return this.db.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBookingAtomic(bookingId: string, userId: string, now: Date): Promise<Booking> {
    return this.db.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('You are not authorized to cancel this booking', 403);
      }

      if (booking.status === 'CANCELLED') {
        throw new AppError('Booking is already cancelled', 400);
      }

      if (booking.event.dateTime <= now) {
        throw new AppError('Cannot cancel booking for an event that has already started', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: {
          seatsAvailable: { increment: booking.tickets },
        },
      });

      return tx.booking.update({
        where: { id: bookingId },
        data: { status: 'CANCELLED' },
      });
    });
  }
}
