import { BookTicketsDto } from '../dto/booking.dto';
import { BookingEntity, BookingWithEventEntity } from '../entities/booking.entity';
import { IBookingRepository } from '../repository/booking.repository';

/**
 * Business logic layer for ticket booking, user booking history, and cancellations.
 */
export class BookingService {
  constructor(private readonly bookingRepository: IBookingRepository) {}

  async bookTickets(
    userId: string,
    eventId: string,
    dto: BookTicketsDto,
    now: Date = new Date(),
  ): Promise<BookingEntity> {
    return this.bookingRepository.bookTickets(userId, eventId, dto.tickets, now);
  }

  async getMyBookings(userId: string): Promise<BookingWithEventEntity[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(
    bookingId: string,
    userId: string,
    now: Date = new Date(),
  ): Promise<BookingEntity> {
    return this.bookingRepository.cancelBooking(bookingId, userId, now);
  }
}
