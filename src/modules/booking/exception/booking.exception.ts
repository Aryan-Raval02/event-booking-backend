import { ConflictException } from '../../../exception/conflict.exception';
import { ForbiddenException } from '../../../exception/forbidden.exception';
import { NotFoundException } from '../../../exception/not-found.exception';
import { ValidationException } from '../../../exception/validation.exception';

/**
 * Raised when a booking ID does not exist.
 */
export class BookingNotFoundException extends NotFoundException {
  constructor(bookingId: string) {
    super(`Booking with ID "${bookingId}" was not found`);
  }
}

/**
 * Raised when requested tickets exceed the available seats for an event.
 */
export class InsufficientSeatsException extends ConflictException {
  constructor(available: number, requested: number) {
    super(`Only ${available} seat(s) available; cannot book ${requested} ticket(s)`);
  }
}

/**
 * Raised when attempting to book tickets for an event that has already started or passed.
 */
export class PastEventBookingException extends ValidationException {
  constructor() {
    super('Cannot book tickets for a past event that has already started');
  }
}

/**
 * Raised when attempting to cancel a booking after the event has started.
 */
export class PastEventCancellationException extends ValidationException {
  constructor() {
    super('Cannot cancel a booking after the event has started');
  }
}

/**
 * Raised when attempting to cancel a booking that is already cancelled.
 */
export class BookingAlreadyCancelledException extends ConflictException {
  constructor() {
    super('This booking has already been cancelled');
  }
}

/**
 * Raised when a user attempts to cancel another user's booking.
 */
export class BookingOwnershipException extends ForbiddenException {
  constructor() {
    super('Only the user who made this booking can cancel it');
  }
}
