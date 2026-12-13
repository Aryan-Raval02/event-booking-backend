import { z } from 'zod';
import { EventCategory } from '../enums/event-category.enum';

const categorySchema = z.preprocess(
  (val) => (typeof val === 'string' ? val.trim().toUpperCase() : val),
  z.nativeEnum(EventCategory, {
    errorMap: () => ({
      message: `Category must be one of: ${Object.values(EventCategory).join(', ')}`,
    }),
  }),
);

const optionalNumberQuery = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : Number(val)),
  z.number().nonnegative().optional(),
);

const optionalDateQuery = z.preprocess(
  (val) => (val === '' || val === undefined ? undefined : val),
  z.coerce.date().optional(),
);

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  venue: z.string().trim().min(2, 'Venue is required').max(150),
  category: categorySchema,
  dateTime: z.coerce.date({ invalid_type_error: 'Valid event date and time is required' }),
  ticketPrice: z.number().nonnegative('Ticket price must be zero or positive'),
  seatsAvailable: z
    .number()
    .int('Seats available must be a whole number')
    .nonnegative('Seats available cannot be negative'),
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' },
);

export const searchEventSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: categorySchema.optional(),
  startDate: optionalDateQuery,
  endDate: optionalDateQuery,
  minPrice: optionalNumberQuery,
  maxPrice: optionalNumberQuery,
});

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'At least 1 seat must be added'),
});

export type CreateEventDto = z.infer<typeof createEventSchema>;
export type UpdateEventDto = z.infer<typeof updateEventSchema>;
export type SearchEventDto = z.infer<typeof searchEventSchema>;
export type AddSeatsDto = z.infer<typeof addSeatsSchema>;
