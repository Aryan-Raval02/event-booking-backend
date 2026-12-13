import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { corsOptions } from './config/cors.config';
import { globalErrorMiddleware } from './exception/global-error.middleware';
import { NotFoundException } from './exception/not-found.exception';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createBookingRouters } from './modules/booking/booking.routes';
import { createEventRouter } from './modules/event/event.routes';
import { sendSuccess } from './utility/response.util';

/**
 * Configures and returns the Express application without binding a network port.
 */
export function createApp(): Express {
  const app = express();
  const { bookingRouter, eventBookingRouter } = createBookingRouters();

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    sendSuccess(res, 200, { status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventRouter());
  app.use('/api/events', eventBookingRouter);
  app.use('/api/bookings', bookingRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundException('Endpoint not found'));
  });

  app.use(globalErrorMiddleware);

  return app;
}
