import { ConflictException } from '../../../exception/conflict.exception';
import { NotFoundException } from '../../../exception/not-found.exception';

/**
 * Raised when an event identifier does not match any persisted event.
 */
export class EventNotFoundException extends NotFoundException {
  constructor(eventId: string) {
    super(`Event with ID "${eventId}" was not found`);
  }
}

/**
 * Raised when creating or updating an event with an eventCode already owned by another event.
 */
export class DuplicateEventCodeException extends ConflictException {
  constructor(eventCode: string) {
    super(`An event with event code "${eventCode}" already exists`);
  }
}
