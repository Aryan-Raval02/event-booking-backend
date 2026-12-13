import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number' })
    .int('Number of tickets must be a whole number')
    .min(1, 'At least 1 ticket must be booked'),
});

export type BookTicketsDto = z.infer<typeof bookTicketsSchema>;
