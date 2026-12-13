import { Event, Prisma, PrismaClient } from '@prisma/client';
import { EventSearchFilters } from '../types';

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface IEventRepository {
  create(data: CreateEventData): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(filters: EventSearchFilters): Promise<Event[]>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  delete(id: string): Promise<void>;
  incrementSeats(id: string, seats: number): Promise<Event>;
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(data: CreateEventData): Promise<Event> {
    return this.db.event.create({ data });
  }

  async findById(id: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { id } });
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.db.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.db.event.findMany({
      where: {
        dateTime: { gt: now },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async search(filters: EventSearchFilters): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { contains: filters.category };
    }
    if (filters.startDate || filters.endDate) {
      where.dateTime = {
        ...(filters.startDate ? { gte: filters.startDate } : {}),
        ...(filters.endDate ? { lte: filters.endDate } : {}),
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
      };
    }

    return this.db.event.findMany({
      where,
      orderBy: {
        dateTime: 'asc',
      },
    });
  }

  async update(id: string, data: UpdateEventData): Promise<Event> {
    return this.db.event.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.event.delete({ where: { id } });
  }

  async incrementSeats(id: string, seats: number): Promise<Event> {
    return this.db.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
  }
}
