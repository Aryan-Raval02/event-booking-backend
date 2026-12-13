import { NextFunction, Request, Response } from 'express';
import { UnauthorizedException } from '../exception/unauthorized.exception';
import { JwtPayload, JwtService } from './jwt.service';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Creates middleware verifying Bearer JWT tokens on protected routes.
 */
export function createAuthMiddleware(jwtService: JwtService = new JwtService()) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedException('Missing or invalid Authorization header'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedException('Authentication token is required'));
      return;
    }

    try {
      req.user = jwtService.verify(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
