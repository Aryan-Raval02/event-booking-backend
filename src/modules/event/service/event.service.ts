import {
  AddSeatsDto,
  CreateEventDto,
  SearchEventDto,
  UpdateEventDto,
} from '../dto/event.dto';
import { EventEntity } from '../entities/event.entity';
import {
  DuplicateEventCodeException,
  EventNotFoundException,
} from '../exception/event.exception';
import { IEventRepository } from '../repository/event.repository';

/**
 * Business logic layer for event creation, lookup, search, updates, deletion, and seat additions.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(dto: CreateEventDto): Promise<EventEntity> {
    const existing = await this.eventRepository.findByEventCode(dto.eventCode);
    if (existing) {
      throw new DuplicateEventCodeException(dto.eventCode);
    }
    return this.eventRepository.create(dto);
  }

  async getUpcomingEvents(now: Date = new Date()): Promise<EventEntity[]> {
    return this.eventRepository.findUpcoming(now);
  }

  async searchEvents(filters: SearchEventDto): Promise<EventEntity[]> {
    return this.eventRepository.search(filters);
  }

  async updateEvent(id: string, dto: UpdateEventDto): Promise<EventEntity> {
    const existing = await this.requireEventExists(id);

    if (dto.eventCode && dto.eventCode !== existing.eventCode) {
      const codeOwner = await this.eventRepository.findByEventCode(dto.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new DuplicateEventCodeException(dto.eventCode);
      }
    }

    return this.eventRepository.update(id, dto);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.requireEventExists(id);
    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, dto: AddSeatsDto): Promise<EventEntity> {
    await this.requireEventExists(id);
    return this.eventRepository.addSeats(id, dto.seats);
  }

  private async requireEventExists(id: string): Promise<EventEntity> {
    const event = await this.eventRepository.findById(id);
    if (!event) {
      throw new EventNotFoundException(id);
    }
    return event;
  }
}
