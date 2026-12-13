import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database.config';
import { JwtService } from '../src/security/jwt.service';
import { PasswordHasher } from '../src/security/password.hasher';
import { UserRole } from '../src/modules/auth/enums/user-role.enum';

describe('Events Module (TDD)', () => {
  const app = createApp();
  const jwtService = new JwtService();
  const hasher = new PasswordHasher();

  let adminToken: string;
  let userToken: string;

  const futureDate = (daysFromNow: number): string => {
    const d = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
    return d.toISOString();
  };

  const pastDate = (daysAgo: number): string => {
    const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    return d.toISOString();
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const adminHash = await hasher.hash('AdminPass123!');
    const admin = await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@test.local',
        passwordHash: adminHash,
        role: UserRole.ADMIN,
      },
    });
    adminToken = jwtService.sign({
      sub: admin.id,
      email: admin.email,
      role: UserRole.ADMIN,
    });

    const userHash = await hasher.hash('UserPass123!');
    const user = await prisma.user.create({
      data: {
        name: 'Standard User',
        email: 'user@test.local',
        passwordHash: userHash,
        role: UserRole.USER,
      },
    });
    userToken = jwtService.sign({
      sub: user.id,
      email: user.email,
      role: UserRole.USER,
    });
  });

  describe('POST /api/events', () => {
    it('allows Admin to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Global Tech Summit',
          venue: 'Grand Convention Center',
          category: 'conference',
          dateTime: futureDate(10),
          ticketPrice: 149.5,
          seatsAvailable: 200,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'Global Tech Summit',
        venue: 'Grand Convention Center',
        category: 'CONFERENCE',
        ticketPrice: 149.5,
        seatsAvailable: 200,
      });
      expect(res.body.data.event.id).toBeTruthy();
    });

    it('rejects non-admin users with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONC-101',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      const payload = {
        eventCode: 'DUP-001',
        name: 'First Event',
        venue: 'Main Hall',
        category: 'concert',
        dateTime: futureDate(5),
        ticketPrice: 60,
        seatsAvailable: 50,
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/event code/i);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns only upcoming events sorted chronologically and excludes past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'PAST-1',
            name: 'Past Show',
            venue: 'Old Theater',
            category: 'THEATRE',
            dateTime: new Date(pastDate(2)),
            ticketPrice: 30,
            seatsAvailable: 10,
          },
          {
            eventCode: 'UP-LATER',
            name: 'Later Concert',
            venue: 'Stadium',
            category: 'CONCERT',
            dateTime: new Date(futureDate(20)),
            ticketPrice: 80,
            seatsAvailable: 100,
          },
          {
            eventCode: 'UP-SOON',
            name: 'Soon Match',
            venue: 'Sports Complex',
            category: 'SPORTS',
            dateTime: new Date(futureDate(3)),
            ticketPrice: 45,
            seatsAvailable: 50,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.events).toHaveLength(2);
      expect(res.body.data.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'UP-SOON',
        'UP-LATER',
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'SRCH-1',
            name: 'Indie Jazz Night',
            venue: 'Blue Note Club',
            category: 'CONCERT',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 40,
            seatsAvailable: 80,
          },
          {
            eventCode: 'SRCH-2',
            name: 'Cloud Architecture Conf',
            venue: 'Metro Expo',
            category: 'CONFERENCE',
            dateTime: new Date(futureDate(15)),
            ticketPrice: 250,
            seatsAvailable: 300,
          },
          {
            eventCode: 'SRCH-3',
            name: 'City Derby Finals',
            venue: 'Metro Stadium',
            category: 'SPORTS',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 120,
            seatsAvailable: 500,
          },
        ],
      });
    });

    it('filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.data.events).toHaveLength(1);
      expect(byName.body.data.events[0].eventCode).toBe('SRCH-1');

      const byVenueAndPrice = await request(app)
        .get('/api/events/search?venue=metro&minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndPrice.status).toBe(200);
      expect(byVenueAndPrice.body.data.events).toHaveLength(1);
      expect(byVenueAndPrice.body.data.events[0].eventCode).toBe('SRCH-3');

      const byCategory = await request(app)
        .get('/api/events/search?category=conference')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data.events).toHaveLength(1);
      expect(byCategory.body.data.events[0].eventCode).toBe('SRCH-2');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${futureDate(10)}&endDate=${futureDate(20)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.data.events).toHaveLength(1);
      expect(byDateRange.body.data.events[0].eventCode).toBe('SRCH-2');
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows Admin to update event while keeping its own eventCode, and rejects colliding eventCode', async () => {
      const eventA = await prisma.event.create({
        data: {
          eventCode: 'EVT-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'THEATRE',
          dateTime: new Date(futureDate(7)),
          ticketPrice: 55,
          seatsAvailable: 60,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'EVT-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'CONCERT',
          dateTime: new Date(futureDate(8)),
          ticketPrice: 75,
          seatsAvailable: 60,
        },
      });

      const keepOwnCode = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-A', name: 'Event A Updated', ticketPrice: 65 });

      expect(keepOwnCode.status).toBe(200);
      expect(keepOwnCode.body.data.event.name).toBe('Event A Updated');
      expect(keepOwnCode.body.data.event.ticketPrice).toBe(65);

      const collideCode = await request(app)
        .put(`/api/events/${eventA.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-B' });

      expect(collideCode.status).toBe(409);
    });

    it('rejects non-admin update and delete with 403, and allows Admin delete', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'DEL-1',
          name: 'Delete Me',
          venue: 'Hall',
          category: 'SPORTS',
          dateTime: new Date(futureDate(9)),
          ticketPrice: 20,
          seatsAvailable: 30,
        },
      });

      const userUpdate = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Hacked' });
      expect(userUpdate.status).toBe(403);

      const userDelete = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDelete.status).toBe(403);

      const adminDelete = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDelete.status).toBe(200);

      const deleteAgain = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteAgain.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows Admin to add whole-number seats >= 1 and rejects invalid counts or non-admin users', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'SEAT-1',
          name: 'Seat Expansion Show',
          venue: 'Arena',
          category: 'CONCERT',
          dateTime: new Date(futureDate(4)),
          ticketPrice: 90,
          seatsAvailable: 10,
        },
      });

      const userAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userAttempt.status).toBe(403);

      const invalidAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(invalidAttempt.status).toBe(400);

      const floatAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 2.5 });
      expect(floatAttempt.status).toBe(400);

      const validAttempt = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(validAttempt.status).toBe(200);
      expect(validAttempt.body.data.event.seatsAvailable).toBe(60);
    });
  });
});
