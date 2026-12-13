import { Request, Response } from 'express';
import { UnauthorizedException } from '../../../exception/unauthorized.exception';
import { sendSuccess } from '../../../utility/response.util';
import { parseWithSchema } from '../../../utility/validation.util';
import { bookTicketsSchema } from '../dto/booking.dto';
import { BookingService } from '../service/booking.service';

/**
 * HTTP controller handling booking and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedException();
    }
    const dto = parseWithSchema(bookTicketsSchema, req.body);
    const booking = await this.bookingService.bookTickets(req.user.sub, req.params.id, dto);
    sendSuccess(res, 201, { booking }, 'Tickets booked successfully');
  };

  myBookings = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedException();
    }
    const bookings = await this.bookingService.getMyBookings(req.user.sub);
    sendSuccess(res, 200, { bookings });
  };

  cancel = async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedException();
    }
    const booking = await this.bookingService.cancelBooking(req.params.id, req.user.sub);
    sendSuccess(res, 200, { booking }, 'Booking cancelled successfully');
  };
}
