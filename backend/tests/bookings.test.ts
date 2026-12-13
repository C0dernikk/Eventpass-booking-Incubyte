import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/repositories/prisma';

describe('Bookings & Cancellation Module (Red Phase)', () => {
  let userToken: string;
  let userId: string;
  let otherUserToken: string;

  const futureDate = (daysFromNow: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date;
  };

  const pastDate = (daysAgo: number): Date => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date;
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const userRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Booker',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    userId = userRes.body.id;

    const userLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    userToken = userLogin.body.token;

    await request(app).post('/api/auth/register').send({
      name: 'Bob Booker',
      email: 'bob@example.com',
      password: 'Password123!',
    });
    const otherLogin = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });
    otherUserToken = otherLogin.body.token;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book (Protected)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events/some-id/book').send({ tickets: 2 });
      expect(res.status).toBe(401);
    });

    it('books tickets, creates CONFIRMED booking with accurate totalPrice, returns 201, and decrements seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-1',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          category: 'Music',
          dateTime: futureDate(10),
          ticketPrice: 75.5,
          seatsAvailable: 20,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 2,
        totalPrice: 151,
        status: 'CONFIRMED',
      });
      expect(res.body.id).toBeDefined();
      expect(res.body.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(18);
    });

    it('rejects invalid ticket quantities (missing, 0, -1, 1.5, or exceeding seatsAvailable) with 400 and leaves seatsAvailable unchanged', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-BOOK-VAL',
          name: 'Limited Show',
          venue: 'Club',
          category: 'Music',
          dateTime: futureDate(10),
          ticketPrice: 50,
          seatsAvailable: 5,
        },
      });

      const invalidPayloads = [
        {},
        { tickets: 0 },
        { tickets: -1 },
        { tickets: 1.5 },
        { tickets: 6 },
      ];

      for (const payload of invalidPayloads) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send(payload);

        expect(res.status).toBe(400);
      }

      const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(5);
    });

    it('returns 404 when the event does not exist', async () => {
      const res = await request(app)
        .post('/api/events/non-existent-event/book')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(404);
    });

    it('rejects booking when the event dateTime has already passed with 400', async () => {
      const pastEvent = await prisma.event.create({
        data: {
          eventCode: 'EVT-PAST-BOOK',
          name: 'Past Show',
          venue: 'Old Hall',
          category: 'Music',
          dateTime: pastDate(2),
          ticketPrice: 40,
          seatsAvailable: 10,
        },
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);

      const unchangedEvent = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(unchangedEvent?.seatsAvailable).toBe(10);
    });
  });

  describe('GET /api/bookings/me (Protected)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/bookings/me');
      expect(res.status).toBe(401);
    });

    it('returns only the logged-in user bookings with associated event details', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-MY-BOOK',
          name: 'Tech Expo',
          venue: 'Expo Center',
          category: 'Conference',
          dateTime: futureDate(15),
          ticketPrice: 100,
          seatsAvailable: 50,
        },
      });

      // Book as Alice
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Book as Bob
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 3 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({
        userId,
        eventId: event.id,
        tickets: 2,
        totalPrice: 200,
        status: 'CONFIRMED',
      });
      expect(res.body[0].event).toMatchObject({
        id: event.id,
        eventCode: 'EVT-MY-BOOK',
        name: 'Tech Expo',
      });
    });
  });

  describe('POST /api/bookings/:id/cancel (Protected)', () => {
    it('cancels a booking (200) and restores tickets to event seatsAvailable', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANCEL-1',
          name: 'Comedy Night',
          venue: 'Laugh Club',
          category: 'Comedy',
          dateTime: futureDate(7),
          ticketPrice: 30,
          seatsAvailable: 10,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      const bookingId = bookRes.body.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('CANCELLED');

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by a different user with 403', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANCEL-FORBID',
          name: 'Indie Gig',
          venue: 'Stage 2',
          category: 'Music',
          dateTime: futureDate(7),
          ticketPrice: 25,
          seatsAvailable: 20,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancellation if booking is already cancelled with 400', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-CANCEL-TWICE',
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'Music',
          dateTime: futureDate(7),
          ticketPrice: 40,
          seatsAvailable: 15,
        },
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookRes.body.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(secondCancel.status).toBe(400);
    });

    it('rejects cancellation if the event has already started (dateTime <= now) with 400', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-STARTED',
          name: 'Started Show',
          venue: 'Arena',
          category: 'Music',
          dateTime: pastDate(1),
          ticketPrice: 50,
          seatsAvailable: 10,
        },
      });

      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          tickets: 2,
          totalPrice: 100,
          status: 'CONFIRMED',
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
    });

    it('returns 404 if booking ID does not exist', async () => {
      const res = await request(app)
        .post('/api/bookings/non-existent-booking/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
    });
  });
});
