import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/repositories/prisma';

describe('Events Module (Red Phase)', () => {
  let adminToken: string;
  let userToken: string;

  const futureDate = (daysFromNow: number): string => {
    const date = new Date();
    date.setDate(date.getDate() + daysFromNow);
    return date.toISOString();
  };

  const pastDate = (daysAgo: number): string => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString();
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    // Register admin user and promote to ADMIN
    await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
    });
    await prisma.user.update({
      where: { email: 'admin@example.com' },
      data: { role: 'ADMIN' },
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'Password123!',
    });
    adminToken = adminLogin.body.token;

    // Register regular user
    await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
    });
    const userLogin = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: 'Password123!',
    });
    userToken = userLogin.body.token;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/events (Admin only)', () => {
    const validEvent = {
      eventCode: 'EVT-100',
      name: 'TypeScript Conf 2027',
      venue: 'Convention Center',
      category: 'Conference',
      dateTime: futureDate(30),
      ticketPrice: 99.99,
      seatsAvailable: 200,
    };

    it('creates a new event and returns 201 for ADMIN', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        eventCode: validEvent.eventCode,
        name: validEvent.name,
        venue: validEvent.venue,
        category: validEvent.category,
        ticketPrice: validEvent.ticketPrice,
        seatsAvailable: validEvent.seatsAvailable,
      });
      expect(res.body.id).toBeDefined();
      expect(res.body.createdAt).toBeDefined();
      expect(res.body.updatedAt).toBeDefined();
    });

    it('rejects duplicate eventCode with 409', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEvent, name: 'Another Event' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body).toMatchObject({ status: 'error' });
    });

    it('rejects negative ticketPrice or negative seatsAvailable with 400', async () => {
      const negativePrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEvent, eventCode: 'EVT-NEG-PRICE', ticketPrice: -10 });
      expect(negativePrice.status).toBe(400);

      const negativeSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validEvent, eventCode: 'EVT-NEG-SEATS', seatsAvailable: -5 });
      expect(negativeSeats.status).toBe(400);
    });

    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).post('/api/events').send(validEvent);
      expect(res.status).toBe(401);
    });

    it('rejects non-admin USER tokens with 403', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEvent);
      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/events (Protected)', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns upcoming events ordered chronologically and excludes past events', async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-PAST',
            name: 'Past Concert',
            venue: 'Old Hall',
            category: 'Music',
            dateTime: new Date(pastDate(5)),
            ticketPrice: 50,
            seatsAvailable: 100,
          },
          {
            eventCode: 'EVT-LATER',
            name: 'Later Concert',
            venue: 'Arena B',
            category: 'Music',
            dateTime: new Date(futureDate(20)),
            ticketPrice: 80,
            seatsAvailable: 150,
          },
          {
            eventCode: 'EVT-SOONER',
            name: 'Sooner Concert',
            venue: 'Arena A',
            category: 'Music',
            dateTime: new Date(futureDate(5)),
            ticketPrice: 60,
            seatsAvailable: 120,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].eventCode).toBe('EVT-SOONER');
      expect(res.body[1].eventCode).toBe('EVT-LATER');
    });
  });

  describe('GET /api/events/search (Protected)', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-ROCK',
            name: 'Rock Night',
            venue: 'Madison Square',
            category: 'Music',
            dateTime: new Date(futureDate(10)),
            ticketPrice: 120,
            seatsAvailable: 100,
          },
          {
            eventCode: 'EVT-TECH',
            name: 'AI Summit',
            venue: 'Tech Hub',
            category: 'Conference',
            dateTime: new Date(futureDate(25)),
            ticketPrice: 250,
            seatsAvailable: 300,
          },
          {
            eventCode: 'EVT-JAZZ',
            name: 'Jazz Evening',
            venue: 'Blue Note',
            category: 'Music',
            dateTime: new Date(futureDate(40)),
            ticketPrice: 45,
            seatsAvailable: 80,
          },
        ],
      });
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=Music')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body).toHaveLength(2);

      const byNameAndVenue = await request(app)
        .get('/api/events/search?name=Rock&venue=Madison')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byNameAndVenue.status).toBe(200);
      expect(byNameAndVenue.body).toHaveLength(1);
      expect(byNameAndVenue.body[0].eventCode).toBe('EVT-ROCK');

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body).toHaveLength(1);
      expect(byPriceRange.body[0].eventCode).toBe('EVT-ROCK');

      const byDateRange = await request(app)
        .get(`/api/events/search?startDate=${encodeURIComponent(futureDate(20))}&endDate=${encodeURIComponent(futureDate(30))}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body).toHaveLength(1);
      expect(byDateRange.body[0].eventCode).toBe('EVT-TECH');
    });

    it('matches lowercase and partial queries for name and venue regardless of casing', async () => {
      await prisma.event.create({
        data: {
          eventCode: 'EVT-SYMPH',
          name: 'Midnight Symphony Orchestra',
          venue: 'Royal Albert Hall',
          category: 'Concert',
          dateTime: new Date(futureDate(15)),
          ticketPrice: 90,
          seatsAvailable: 120,
        },
      });

      const byLowerName = await request(app)
        .get('/api/events/search?name=symphony')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byLowerName.status).toBe(200);
      expect(byLowerName.body).toHaveLength(1);
      expect(byLowerName.body[0].eventCode).toBe('EVT-SYMPH');

      const byLowerVenue = await request(app)
        .get('/api/events/search?venue=%20royal%20')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byLowerVenue.status).toBe(200);
      expect(byLowerVenue.body).toHaveLength(1);
      expect(byLowerVenue.body[0].eventCode).toBe('EVT-SYMPH');
    });
  });

  describe('PUT /api/events/:id (Admin only)', () => {
    it('updates event details and returns 200', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-UPD-1',
          name: 'Original Name',
          venue: 'Old Venue',
          category: 'Workshop',
          dateTime: new Date(futureDate(15)),
          ticketPrice: 40,
          seatsAvailable: 50,
        },
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', ticketPrice: 55 });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Name');
      expect(res.body.ticketPrice).toBe(55);
    });

    it('rejects updating eventCode to one already used by another event with 409', async () => {
      const event1 = await prisma.event.create({
        data: {
          eventCode: 'EVT-ONE',
          name: 'Event One',
          venue: 'Venue 1',
          category: 'Music',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 50,
          seatsAvailable: 100,
        },
      });
      const event2 = await prisma.event.create({
        data: {
          eventCode: 'EVT-TWO',
          name: 'Event Two',
          venue: 'Venue 2',
          category: 'Music',
          dateTime: new Date(futureDate(12)),
          ticketPrice: 60,
          seatsAvailable: 100,
        },
      });

      const res = await request(app)
        .put(`/api/events/${event2.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: event1.eventCode });

      expect(res.status).toBe(409);
    });

    it('returns 404 for unknown event ID', async () => {
      const res = await request(app)
        .put('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'No Event' });

      expect(res.status).toBe(404);
    });

    it('blocks non-admins with 403', async () => {
      const res = await request(app)
        .put('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Blocked' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id (Admin only)', () => {
    it('deletes an event and returns 200 or 204', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-1',
          name: 'To Delete',
          venue: 'Venue',
          category: 'Music',
          dateTime: new Date(futureDate(10)),
          ticketPrice: 30,
          seatsAvailable: 25,
        },
      });

      const res = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect([200, 204]).toContain(res.status);

      const deleted = await prisma.event.findUnique({ where: { id: event.id } });
      expect(deleted).toBeNull();
    });

    it('returns 404 if event is not found', async () => {
      const res = await request(app)
        .delete('/api/events/non-existent-id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    it('blocks non-admins with 403', async () => {
      const res = await request(app)
        .delete('/api/events/some-id')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events/:id/add-seats (Admin only)', () => {
    it('increments seatsAvailable by the given positive integer and returns 200', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-SEATS-1',
          name: 'Seat Expansion',
          venue: 'Main Hall',
          category: 'Theater',
          dateTime: new Date(futureDate(14)),
          ticketPrice: 75,
          seatsAvailable: 100,
        },
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(150);
    });

    it('rejects non-positive or non-integer values (0, -5, 2.5) with 400', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-SEATS-2',
          name: 'Seat Validation',
          venue: 'Main Hall',
          category: 'Theater',
          dateTime: new Date(futureDate(14)),
          ticketPrice: 75,
          seatsAvailable: 100,
        },
      });

      for (const invalidSeats of [0, -5, 2.5]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: invalidSeats });

        expect(res.status).toBe(400);
      }
    });

    it('blocks non-admins with 403', async () => {
      const res = await request(app)
        .post('/api/events/some-id/add-seats')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 10 });

      expect(res.status).toBe(403);
    });
  });
});
