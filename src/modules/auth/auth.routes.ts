import { Router } from 'express';
import { createAuthMiddleware } from '../../security/auth.middleware';
import { asyncHandler } from '../../utility/async-handler.util';
import { AuthController } from './controller/auth.controller';
import { PrismaUserRepository } from './repository/user.repository';
import { AuthService } from './service/auth.service';

/**
 * Builds the router for `/api/auth` endpoints.
 */
export function createAuthRouter(): Router {
  const router = Router();
  const userRepository = new PrismaUserRepository();
  const authService = new AuthService(userRepository);
  const authController = new AuthController(authService);
  const authenticate = createAuthMiddleware();

  router.post('/register', asyncHandler(authController.register));
  router.post('/login', asyncHandler(authController.login));
  router.get('/me', authenticate, asyncHandler(authController.me));

  return router;
}
