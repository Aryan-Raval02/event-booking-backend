import { AppException } from './app.exception';

/**
 * Raised when authentication is missing, malformed, or expired.
 */
export class UnauthorizedException extends AppException {
  constructor(message = 'Authentication required') {
    super(401, message, 'UNAUTHORIZED');
  }
}
