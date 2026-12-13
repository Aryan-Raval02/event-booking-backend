import { EventEntity } from '../../event/entities/event.entity';
import { BookingStatus } from '../enums/booking-status.enum';

export interface BookingEntity {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
}

export interface BookingWithEventEntity extends BookingEntity {
  event: EventEntity;
}
