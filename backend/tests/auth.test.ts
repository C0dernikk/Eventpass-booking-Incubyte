import express, { Request, Response } from 'express';
import request from 'supertest';
import { app } from '../src/app';
import { authenticate, authorize } from '../src/middlewares/auth.middleware';
import { prisma } from '../src/repositories/prisma';

function decodeJwtPayload(token: string): Record<string, unknown> {
  const parts = token.split('.');
  expect(parts).toHaveLength(3);
  const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
  return JSON.parse(payloadJson) as Record<string, unknown>;
}

describe('User Authentication (Red Phase)', () => {
  const testUser = {
    name: 'Alice Tester',
    email: 'alice@example.com',
    password: 'StrongPassword123!',
  };

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user, hashes the password, and returns 201 without passwordHash', async () => {
      const response = await request(app).post('/api/auth/register').send(testUser);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        name: testUser.name,
        email: testUser.email,
        role: 'USER',
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
      expect(response.body.passwordHash).toBeUndefined();
      expect(response.body.password).toBeUndefined();

      const savedUser = await prisma.user.findUnique({
        where: { email: testUser.email },
      });
      expect(savedUser).not.toBeNull();
      expect(savedUser?.passwordHash).toBeDefined();
      expect(savedUser?.passwordHash).not.toBe(testUser.password);
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send(testUser);

      const duplicateResponse = await request(app).post('/api/auth/register').send(testUser);

      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body).toMatchObject({
        status: 'error',
      });
    });

    it('rejects missing or invalid fields with 400', async () => {
      const missingFields = await request(app).post('/api/auth/register').send({
        email: 'incomplete@example.com',
      });
      expect(missingFields.status).toBe(400);

      const invalidEmail = await request(app).post('/api/auth/register').send({
        name: 'Bad Email',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      });
      expect(invalidEmail.status).toBe(400);

      const shortPassword = await request(app).post('/api/auth/register').send({
        name: 'Short Pass',
        email: 'short@example.com',
        password: '123',
      });
      expect(shortPassword.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(testUser);
    });

    it('authenticates valid credentials and returns 200 with a signed JWT containing userId and role', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: testUser.email,
        password: testUser.password,
      });

      expect(response.status).toBe(200);
      expect(typeof response.body.token).toBe('string');

      const payload = decodeJwtPayload(response.body.token);
      expect(typeof payload.userId).toBe('string');
      expect(payload.role).toBe('USER');
    });

    it('rejects invalid password with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: testUser.email,
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        status: 'error',
      });
    });

    it('rejects non-existent email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: testUser.password,
      });

      expect(response.status).toBe(401);
      expect(response.body).toMatchObject({
        status: 'error',
      });
    });
  });

  describe('Auth Middlewares (authenticate & authorize)', () => {
    const protectedApp = express();
    protectedApp.use(express.json());
    protectedApp.get('/protected', authenticate, (req: Request, res: Response) => {
      res.status(200).json({ user: req.user });
    });
    protectedApp.get('/admin-only', authenticate, authorize('ADMIN'), (_req: Request, res: Response) => {
      res.status(200).json({ ok: true });
    });

    it('rejects requests without a token with 401', async () => {
      const response = await request(protectedApp).get('/protected');

      expect(response.status).toBe(401);
    });

    it('rejects requests with an invalid token with 401', async () => {
      const response = await request(protectedApp)
        .get('/protected')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(response.status).toBe(401);
    });

    it('rejects non-admin users hitting admin-only routes with 403', async () => {
      await request(app).post('/api/auth/register').send(testUser);
      const loginRes = await request(app).post('/api/auth/login').send({
        email: testUser.email,
        password: testUser.password,
      });

      const response = await request(protectedApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(response.status).toBe(403);
    });

    it('allows admin users to access admin-only routes', async () => {
      await request(app).post('/api/auth/register').send(testUser);
      await prisma.user.update({
        where: { email: testUser.email },
        data: { role: 'ADMIN' },
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: testUser.email,
        password: testUser.password,
      });

      const response = await request(protectedApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });
});
