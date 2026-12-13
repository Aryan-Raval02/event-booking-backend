import { Prisma, PrismaClient } from '@prisma/client';
import { prisma } from '../../../config/database.config';
import {
  CreateEventDto,
  SearchEventDto,
  UpdateEventDto,
} from '../dto/event.dto';
import { EventEntity } from '../entities/event.entity';
import { EventCategory } from '../enums/event-category.enum';

export interface IEventRepository {
  findById(id: string): Promise<EventEntity | null>;
  findByEventCode(eventCode: string): Promise<EventEntity | null>;
  findUpcoming(now: Date): Promise<EventEntity[]>;
  search(filters: SearchEventDto): Promise<EventEntity[]>;
  create(input: CreateEventDto): Promise<EventEntity>;
  update(id: string, input: UpdateEventDto): Promise<EventEntity>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventEntity>;
}

/**
 * Prisma-backed repository for event catalog persistence and filtering.
 */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  async findById(id: string): Promise<EventEntity | null> {
    const event = await this.db.event.findUnique({ where: { id } });
    return event ? this.mapRecord(event) : null;
  }

  async findByEventCode(eventCode: string): Promise<EventEntity | null> {
    const event = await this.db.event.findUnique({ where: { eventCode } });
    return event ? this.mapRecord(event) : null;
  }

  async findUpcoming(now: Date): Promise<EventEntity[]> {
    const events = await this.db.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' },
    });
    return events.map((e) => this.mapRecord(e));
  }

  async search(filters: SearchEventDto): Promise<EventEntity[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = filters.category;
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

    const events = await this.db.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
    return events.map((e) => this.mapRecord(e));
  }

  async create(input: CreateEventDto): Promise<EventEntity> {
    const event = await this.db.event.create({
      data: {
        eventCode: input.eventCode,
        name: input.name,
        venue: input.venue,
        category: input.category,
        dateTime: input.dateTime,
        ticketPrice: input.ticketPrice,
        seatsAvailable: input.seatsAvailable,
      },
    });
    return this.mapRecord(event);
  }

  async update(id: string, input: UpdateEventDto): Promise<EventEntity> {
    const event = await this.db.event.update({
      where: { id },
      data: {
        ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.venue !== undefined ? { venue: input.venue } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
        ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
        ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      },
    });
    return this.mapRecord(event);
  }

  async delete(id: string): Promise<void> {
    await this.db.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<EventEntity> {
    const event = await this.db.event.update({
      where: { id },
      data: {
        seatsAvailable: { increment: seats },
      },
    });
    return this.mapRecord(event);
  }

  private mapRecord(record: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    seatsAvailable: number;
    createdAt: Date;
    updatedAt: Date;
  }): EventEntity {
    return {
      ...record,
      category: record.category as EventCategory,
    };
  }
}
