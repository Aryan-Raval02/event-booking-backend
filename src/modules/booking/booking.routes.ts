import { Router } from 'express';
import { createAuthMiddleware } from '../../security/auth.middleware';
import { asyncHandler } from '../../utility/async-handler.util';
import { BookingController } from './controller/booking.controller';
import { PrismaBookingRepository } from './repository/booking.repository';
import { BookingService } from './service/booking.service';

/**
 * Builds routers for `/api/bookings` and `/api/events/:id/book`.
 */
export function createBookingRouters(): {
  bookingRouter: Router;
  eventBookingRouter: Router;
} {
  const bookingRepository = new PrismaBookingRepository();
  const bookingService = new BookingService(bookingRepository);
  const bookingController = new BookingController(bookingService);
  const authenticate = createAuthMiddleware();

  const bookingRouter = Router();
  bookingRouter.use(authenticate);
  bookingRouter.get('/me', asyncHandler(bookingController.myBookings));
  bookingRouter.post('/:id/cancel', asyncHandler(bookingController.cancel));

  const eventBookingRouter = Router();
  eventBookingRouter.use(authenticate);
  eventBookingRouter.post('/:id/book', asyncHandler(bookingController.book));

  return { bookingRouter, eventBookingRouter };
}
