import { Router } from 'express';
import { createAuthMiddleware } from '../../security/auth.middleware';
import { requireRole } from '../../security/role.middleware';
import { asyncHandler } from '../../utility/async-handler.util';
import { UserRole } from '../auth/enums/user-role.enum';
import { EventController } from './controller/event.controller';
import { PrismaEventRepository } from './repository/event.repository';
import { EventService } from './service/event.service';

/**
 * Builds the router for `/api/events` endpoints.
 */
export function createEventRouter(): Router {
  const router = Router();
  const eventRepository = new PrismaEventRepository();
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  const authenticate = createAuthMiddleware();
  const adminOnly = requireRole(UserRole.ADMIN);

  router.use(authenticate);

  router.get('/search', asyncHandler(eventController.search));
  router.get('/', asyncHandler(eventController.listUpcoming));

  router.post('/', adminOnly, asyncHandler(eventController.create));
  router.put('/:id', adminOnly, asyncHandler(eventController.update));
  router.delete('/:id', adminOnly, asyncHandler(eventController.remove));
  router.post('/:id/add-seats', adminOnly, asyncHandler(eventController.addSeats));

  return router;
}
