import { AppException } from './app.exception';

/**
 * Raised when an authenticated user lacks permissions for the requested resource or action.
 */
export class ForbiddenException extends AppException {
  constructor(message = 'You do not have permission to perform this action') {
    super(403, message, 'FORBIDDEN');
  }
}
