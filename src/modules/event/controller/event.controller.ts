import { Request, Response } from 'express';
import { sendSuccess } from '../../../utility/response.util';
import { parseWithSchema } from '../../../utility/validation.util';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventSchema,
  updateEventSchema,
} from '../dto/event.dto';
import { EventService } from '../service/event.service';

/**
 * HTTP controller for `/api/events` endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const dto = parseWithSchema(createEventSchema, req.body);
    const event = await this.eventService.createEvent(dto);
    sendSuccess(res, 201, { event }, 'Event created successfully');
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.getUpcomingEvents();
    sendSuccess(res, 200, { events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = parseWithSchema(searchEventSchema, req.query);
    const events = await this.eventService.searchEvents(filters);
    sendSuccess(res, 200, { events });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const dto = parseWithSchema(updateEventSchema, req.body);
    const event = await this.eventService.updateEvent(req.params.id, dto);
    sendSuccess(res, 200, { event }, 'Event updated successfully');
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(req.params.id);
    sendSuccess(res, 200, { deleted: true }, 'Event deleted successfully');
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const dto = parseWithSchema(addSeatsSchema, req.body);
    const event = await this.eventService.addSeats(req.params.id, dto);
    sendSuccess(res, 200, { event }, 'Seats added successfully');
  };
}
