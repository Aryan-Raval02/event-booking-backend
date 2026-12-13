import { ConflictException } from '../../../exception/conflict.exception';
import { UnauthorizedException } from '../../../exception/unauthorized.exception';

/**
 * Raised when attempting to register with an email address already in use.
 */
export class EmailAlreadyExistsException extends ConflictException {
  constructor(email: string) {
    super(`An account with email "${email}" already exists`);
  }
}

/**
 * Raised when login email or password verification fails.
 */
export class InvalidCredentialsException extends UnauthorizedException {
  constructor() {
    super('Invalid email or password');
  }
}
