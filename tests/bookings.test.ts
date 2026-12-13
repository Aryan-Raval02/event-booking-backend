import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database.config';
import { JwtService } from '../src/security/jwt.service';
import { PasswordHasher } from '../src/security/password.hasher';
import { UserRole } from '../src/modules/auth/enums/user-role.enum';

describe('Bookings Module (TDD)', () => {
  const app = createApp();
  const jwtService = new JwtService();
  const hasher = new PasswordHasher();

  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;
  let aliceId: string;

  const futureDate = (daysFromNow: number): Date =>
    new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);

  const pastDate = (daysAgo: number): Date =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const hash = await hasher.hash('Password123!');

    const admin = await prisma.user.create({
      data: { name: 'Admin', email: 'admin@book.local', passwordHash: hash, role: UserRole.ADMIN },
    });
    adminToken = jwtService.sign({ sub: admin.id, email: admin.email, role: UserRole.ADMIN });

    const alice = await prisma.user.create({
      data: { name: 'Alice', email: 'alice@book.local', passwordHash: hash, role: UserRole.USER },
    });
    aliceId = alice.id;
    aliceToken = jwtService.sign({ sub: alice.id, email: alice.email, role: UserRole.USER });

    const bob = await prisma.user.create({
      data: { name: 'Bob', email: 'bob@book.local', passwordHash: hash, role: UserRole.USER },
    });
    bobToken = jwtService.sign({ sub: bob.id, email: bob.email, role: UserRole.USER });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decreases seatsAvailable, and snapshots totalPrice at booking time', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-101',
          name: 'Symphony Gala',
          venue: 'Opera House',
          category: 'CONCERT',
          dateTime: futureDate(10),
          ticketPrice: 75.5,
          seatsAvailable: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.booking).toMatchObject({
        userId: aliceId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 226.5,
        status: 'CONFIRMED',
      });
      expect(res.body.data.booking.bookedAt).toBeTruthy();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT alter historical booking totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 120 });

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);
      expect(myBookingsRes.body.data.bookings[0].totalPrice).toBe(226.5);
    });

    it('rejects invalid ticket counts (0, negative, float) without changing seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-VAL',
          name: 'Validation Show',
          venue: 'Club',
          category: 'CONCERT',
          dateTime: futureDate(5),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      for (const invalidTickets of [0, -2, 1.5, '2']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: invalidTickets });

        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched?.seatsAvailable).toBe(10);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without changing seats', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-CAP',
          name: 'Limited Show',
          venue: 'Small Room',
          category: 'THEATRE',
          dateTime: futureDate(5),
          ticketPrice: 40,
          seatsAvailable: 2,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(409);
      expect(res.body.error.message).toMatch(/seat/i);

      const untouched = await prisma.event.findUnique({ where: { id: event.id } });
      expect(untouched?.seatsAvailable).toBe(2);
    });

    it('rejects booking for an event whose dateTime has already passed', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'BOOK-PAST',
          name: 'Yesterday Show',
          venue: 'Old Hall',
          category: 'THEATRE',
          dateTime: pastDate(1),
          ticketPrice: 35,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/past|started/i);

      const untouched = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(untouched?.seatsAvailable).toBe(20);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'BOOK-RACE',
          name: 'Hot Ticket',
          venue: 'Arena',
          category: 'SPORTS',
          dateTime: futureDate(6),
          ticketPrice: 100,
          seatsAvailable: 4,
        },
      });

      const [res1, res2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${aliceToken}`)
          .send({ tickets: 3 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${bobToken}`)
          .send({ tickets: 3 }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);

      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated?.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'MINE-1',
          name: 'Developer Summit',
          venue: 'Tech Hub',
          category: 'CONFERENCE',
          dateTime: futureDate(12),
          ticketPrice: 99,
          seatsAvailable: 50,
        },
      });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${bobToken}`)
        .send({ tickets: 1 });

      const aliceRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(aliceRes.status).toBe(200);
      expect(aliceRes.body.data.bookings).toHaveLength(1);
      expect(aliceRes.body.data.bookings[0].tickets).toBe(2);
      expect(aliceRes.body.data.bookings[0].event.eventCode).toBe('MINE-1');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows the booking owner to cancel before event starts and restores seats, rejecting double-cancel', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-1',
          name: 'Acoustic Evening',
          venue: 'Lounge',
          category: 'CONCERT',
          dateTime: futureDate(8),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.data.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.booking.status).toBe('CANCELLED');

      const eventAfterCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterCancel?.seatsAvailable).toBe(10);

      // Cannot cancel twice
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(secondCancel.status).toBe(409);
      const eventAfterSecond = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterSecond?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by another user (including Admin) with 403 Forbidden', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'CANC-OWN',
          name: 'Private Gala',
          venue: 'Hall',
          category: 'THEATRE',
          dateTime: futureDate(8),
          ticketPrice: 80,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${aliceToken}`)
        .send({ tickets: 2 });

      const bookingId = bookRes.body.data.booking.id;

      const bobAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${bobToken}`);
      expect(bobAttempt.status).toBe(403);

      const adminAttempt = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminAttempt.status).toBe(403);
    });

    it('rejects cancellation if the event has already started', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'CANC-PAST',
          name: 'Started Event',
          venue: 'Arena',
          category: 'SPORTS',
          dateTime: pastDate(1),
          ticketPrice: 60,
          seatsAvailable: 5,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId: aliceId,
          eventId: pastEvent.id,
          tickets: 2,
          totalPrice: 120,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/started|past/i);

      const eventAfter = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(eventAfter?.seatsAvailable).toBe(5);
    });
  });
});
