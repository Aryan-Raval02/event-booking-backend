import { AppException } from './app.exception';

/**
 * Raised when request payload or query parameters fail schema or domain validation.
 */
export class ValidationException extends AppException {
  constructor(message = 'Validation failed', details?: unknown) {
    super(400, message, 'VALIDATION_ERROR', details);
  }
}
