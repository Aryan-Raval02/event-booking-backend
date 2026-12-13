import jwt, { SignOptions } from 'jsonwebtoken';
import { envConfig } from '../config/env.config';
import { UnauthorizedException } from '../exception/unauthorized.exception';
import { UserRole } from '../modules/auth/enums/user-role.enum';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
}

/**
 * Signs and verifies JWT access tokens for authenticated sessions.
 */
export class JwtService {
  constructor(
    private readonly secret: string = envConfig.jwtSecret,
    private readonly expiresIn: string = envConfig.jwtExpiresIn,
  ) {}

  sign(payload: JwtPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, this.secret) as jwt.JwtPayload;
      if (!decoded || typeof decoded.sub !== 'string' || typeof decoded.email !== 'string') {
        throw new UnauthorizedException('Invalid authentication token');
      }
      return {
        sub: decoded.sub,
        email: decoded.email,
        role: decoded.role as UserRole,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired authentication token');
    }
  }
}
