import { PrismaClient } from '@prisma/client';
import { prisma } from '../../../config/database.config';
import { isPastDate } from '../../../utility/date.util';
import { EventCategory } from '../../event/enums/event-category.enum';
import { EventNotFoundException } from '../../event/exception/event.exception';
import { BookingEntity, BookingWithEventEntity } from '../entities/booking.entity';
import { BookingStatus } from '../enums/booking-status.enum';
import {
  BookingAlreadyCancelledException,
  BookingNotFoundException,
  BookingOwnershipException,
  InsufficientSeatsException,
  PastEventBookingException,
  PastEventCancellationException,
} from '../exception/booking.exception';

export interface IBookingRepository {
  bookTickets(userId: string, eventId: string, tickets: number, now: Date): Promise<BookingEntity>;
  findByUserId(userId: string): Promise<BookingWithEventEntity[]>;
  cancelBooking(bookingId: string, userId: string, now: Date): Promise<BookingEntity>;
}

/**
 * Prisma-backed repository managing transactional ticket bookings and cancellations.
 */
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly db: PrismaClient = prisma) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date,
  ): Promise<BookingEntity> {
    return this.db.$transaction(async (tx) => {
      // Perform the conditional seat decrement first so SQLite acquires a write lock immediately.
      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          dateTime: { gt: now },
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new EventNotFoundException(eventId);
      }

      if (updated.count === 0) {
        if (isPastDate(event.dateTime, now)) {
          throw new PastEventBookingException();
        }
        throw new InsufficientSeatsException(event.seatsAvailable, tickets);
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;
      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
      });

      return this.mapBooking(booking);
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEventEntity[]> {
    const bookings = await this.db.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });

    return bookings.map((record) => ({
      ...this.mapBooking(record),
      event: {
        ...record.event,
        category: record.event.category as EventCategory,
      },
    }));
  }

  async cancelBooking(bookingId: string, userId: string, now: Date): Promise<BookingEntity> {
    const existing = await this.db.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!existing) {
      throw new BookingNotFoundException(bookingId);
    }
    if (existing.userId !== userId) {
      throw new BookingOwnershipException();
    }
    if (existing.status === BookingStatus.CANCELLED) {
      throw new BookingAlreadyCancelledException();
    }
    if (isPastDate(existing.event.dateTime, now)) {
      throw new PastEventCancellationException();
    }

    return this.db.$transaction(async (tx) => {
      const updated = await tx.booking.updateMany({
        where: {
          id: bookingId,
          userId,
          status: BookingStatus.CONFIRMED,
        },
        data: {
          status: BookingStatus.CANCELLED,
        },
      });

      if (updated.count === 0) {
        throw new BookingAlreadyCancelledException();
      }

      await tx.event.update({
        where: { id: existing.eventId },
        data: {
          seatsAvailable: { increment: existing.tickets },
        },
      });

      const cancelled = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      return this.mapBooking(cancelled);
    });
  }

  private mapBooking(record: {
    id: string;
    userId: string;
    eventId: string;
    tickets: number;
    totalPrice: number;
    bookedAt: Date;
    status: string;
  }): BookingEntity {
    return {
      ...record,
      status: record.status as BookingStatus,
    };
  }
}
