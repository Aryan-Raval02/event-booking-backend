import { NextFunction, Request, Response } from 'express';
import { ForbiddenException } from '../exception/forbidden.exception';
import { UnauthorizedException } from '../exception/unauthorized.exception';
import { UserRole } from '../modules/auth/enums/user-role.enum';

/**
 * Middleware enforcing that the authenticated user holds one of the permitted roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedException('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenException('Admin privileges required for this operation'));
      return;
    }

    next();
  };
}
