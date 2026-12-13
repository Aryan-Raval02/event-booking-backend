import { AppException } from './app.exception';

/**
 * Raised when an operation violates a uniqueness or state-transition constraint.
 */
export class ConflictException extends AppException {
  constructor(message = 'Resource conflict') {
    super(409, message, 'CONFLICT');
  }
}
