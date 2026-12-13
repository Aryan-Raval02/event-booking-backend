import { AppException } from './app.exception';

/**
 * Raised when a requested entity does not exist.
 */
export class NotFoundException extends AppException {
  constructor(message = 'Resource not found') {
    super(404, message, 'NOT_FOUND');
  }
}
