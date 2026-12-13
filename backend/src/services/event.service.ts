import { Event } from '@prisma/client';
import { IEventRepository, UpdateEventData } from '../repositories/event.repository';
import { CreateEventInput, EventSearchFilters, UpdateEventInput } from '../types';
import { AppError } from '../utils/AppError';

export interface SearchEventQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface IEventService {
  createEvent(input: CreateEventInput): Promise<Event>;
  getUpcomingEvents(): Promise<Event[]>;
  searchEvents(query: SearchEventQuery): Promise<Event[]>;
  updateEvent(id: string, input: UpdateEventInput): Promise<Event>;
  deleteEvent(id: string): Promise<void>;
  addSeats(id: string, seats: unknown): Promise<Event>;
}

export class EventService implements IEventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const eventCode = typeof input?.eventCode === 'string' ? input.eventCode.trim() : '';
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    const venue = typeof input?.venue === 'string' ? input.venue.trim() : '';
    const category = typeof input?.category === 'string' ? input.category.trim() : '';

    if (!eventCode || !name || !venue || !category || !input?.dateTime) {
      throw new AppError('eventCode, name, venue, category, and dateTime are required', 400);
    }

    const dateTime = this.parseValidDate(input.dateTime, 'dateTime');
    this.validatePrice(input.ticketPrice);
    this.validateSeats(input.seatsAvailable);

    const existing = await this.eventRepository.findByEventCode(eventCode);
    if (existing) {
      throw new AppError(`Event with code "${eventCode}" already exists`, 409);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  async getUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(new Date());
  }

  async searchEvents(query: SearchEventQuery): Promise<Event[]> {
    const filters: EventSearchFilters = {};

    if (query.name?.trim()) filters.name = query.name.trim();
    if (query.venue?.trim()) filters.venue = query.venue.trim();
    if (query.category?.trim()) filters.category = query.category.trim();

    if (query.startDate) {
      filters.startDate = this.parseValidDate(query.startDate, 'startDate');
    }
    if (query.endDate) {
      filters.endDate = this.parseValidDate(query.endDate, 'endDate');
    }
    if (query.minPrice !== undefined && query.minPrice !== '') {
      filters.minPrice = this.parseNonNegativeNumber(query.minPrice, 'minPrice');
    }
    if (query.maxPrice !== undefined && query.maxPrice !== '') {
      filters.maxPrice = this.parseNonNegativeNumber(query.maxPrice, 'maxPrice');
    }

    return this.eventRepository.search(filters);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    const updateData: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = input.eventCode.trim();
      if (!normalizedCode) {
        throw new AppError('eventCode cannot be empty', 400);
      }
      if (normalizedCode !== existingEvent.eventCode) {
        const conflict = await this.eventRepository.findByEventCode(normalizedCode);
        if (conflict && conflict.id !== id) {
          throw new AppError(`Event with code "${normalizedCode}" already exists`, 409);
        }
      }
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) updateData.name = input.name.trim();
    if (input.venue !== undefined) updateData.venue = input.venue.trim();
    if (input.category !== undefined) updateData.category = input.category.trim();
    if (input.dateTime !== undefined) {
      updateData.dateTime = this.parseValidDate(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      this.validatePrice(input.ticketPrice);
      updateData.ticketPrice = input.ticketPrice;
    }
    if (input.seatsAvailable !== undefined) {
      this.validateSeats(input.seatsAvailable);
      updateData.seatsAvailable = input.seatsAvailable;
    }

    return this.eventRepository.update(id, updateData);
  }

  async deleteEvent(id: string): Promise<void> {
    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: unknown): Promise<Event> {
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats <= 0) {
      throw new AppError('seats must be a positive integer', 400);
    }

    const existingEvent = await this.eventRepository.findById(id);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    return this.eventRepository.incrementSeats(id, seats);
  }

  private parseValidDate(value: string | Date, fieldName: string): Date {
    const parsed = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new AppError(`Invalid ${fieldName} date`, 400);
    }
    return parsed;
  }

  private validatePrice(price: unknown): void {
    if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
      throw new AppError('ticketPrice must be a non-negative number', 400);
    }
  }

  private validateSeats(seats: unknown): void {
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 0) {
      throw new AppError('seatsAvailable must be a non-negative integer', 400);
    }
  }

  private parseNonNegativeNumber(value: string, fieldName: string): number {
    const parsed = Number(value);
    if (Number.isNaN(parsed) || parsed < 0) {
      throw new AppError(`${fieldName} must be a non-negative number`, 400);
    }
    return parsed;
  }
}
