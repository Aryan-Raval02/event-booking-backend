import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/config/database.config';
import { PasswordHasher } from '../src/security/password.hasher';
import { JwtService } from '../src/security/jwt.service';
import { UserRole } from '../src/modules/auth/enums/user-role.enum';

describe('Auth & Security Module (TDD)', () => {
  const app = createApp();

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  describe('Security primitives', () => {
    it('hashes passwords securely and verifies matching/non-matching passwords', async () => {
      const hasher = new PasswordHasher();
      const hash = await hasher.hash('SecretPass123!');

      expect(hash).not.toBe('SecretPass123!');
      expect(await hasher.verify('SecretPass123!', hash)).toBe(true);
      expect(await hasher.verify('WrongPass123!', hash)).toBe(false);
    });

    it('signs and verifies JWT payloads containing sub, email, and role', () => {
      const jwtService = new JwtService('unit-test-secret-key-at-least-32-chars', '1h');
      const token = jwtService.sign({
        sub: 'user-123',
        email: 'alice@example.com',
        role: UserRole.USER,
      });

      const decoded = jwtService.verify(token);
      expect(decoded.sub).toBe('user-123');
      expect(decoded.email).toBe('alice@example.com');
      expect(decoded.role).toBe(UserRole.USER);
    });
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user with USER role and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user).toMatchObject({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: UserRole.USER,
      });
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('ignores any client-supplied admin role escalation and defaults to USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Mallory',
        email: 'mallory@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe(UserRole.USER);
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/already/i);
    });

    it('rejects invalid email or short password with 400 Bad Request', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'Password123!',
      });
    });

    it('logs in an existing user with valid credentials and returns JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('bob@example.com');
    });

    it('rejects wrong password with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects unknown email with 401 Unauthorized', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Authentication & Authorization Guards', () => {
    it('rejects missing bearer token on protected endpoint with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects malformed or invalid bearer token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('allows authenticated user to access /api/auth/me', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Charlie',
        email: 'charlie@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.data.token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('charlie@example.com');
    });
  });
});
