import request from 'supertest';
import { Express } from 'express';
import { AppDataSource } from '../../data-source';
import { User, UserRole } from '../../entities/User';
import { RefreshToken } from '../../entities/RefreshToken';
import { createServer } from '../../server';
import { tokenService } from '../../services/tokenService';

let app: Express;
const userRepository = AppDataSource.getRepository(User);
const refreshTokenRepository = AppDataSource.getRepository(RefreshToken);

beforeAll(async () => {
  app = await createServer();
});

describe('Auth Endpoints', () => {
  describe('POST /api/auth/register', () => {
    const validUser = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
      password: 'Password123',
      role: UserRole.HOMEOWNER
    };

    it('should register a new user successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUser);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.user.email).toBe(validUser.email);
    });

    it('should not allow duplicate email registration', async () => {
      // First registration
      await request(app)
        .post('/api/auth/register')
        .send(validUser);

      // Second registration with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send(validUser);

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error', 'Email already in use');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('errors');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user
      const hashedPassword = await require('bcryptjs').hash('Password123', 10);
      await userRepository.save({
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
        password: hashedPassword,
        role: UserRole.CONTRACTOR
      });
    });

    it('should login successfully with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'jane@example.com',
          password: 'Password123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'jane@example.com',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error', 'Invalid credentials');
    });
  });

  describe('POST /api/auth/refresh-token', () => {
    let user: User;
    let refreshToken: string;

    beforeEach(async () => {
      // Create a test user
      user = await userRepository.save({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: 'password',
        role: UserRole.HOMEOWNER
      });

      refreshToken = await tokenService.generateRefreshToken(user);
    });

    it('should issue new tokens with valid refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('should not allow reuse of refresh tokens', async () => {
      // First refresh
      await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken });

      // Second refresh with same token
      const response = await request(app)
        .post('/api/auth/refresh-token')
        .send({ refreshToken });

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error', 'Invalid refresh token');
    });
  });

  describe('POST /api/auth/logout', () => {
    let refreshToken: string;

    beforeEach(async () => {
      const user = await userRepository.save({
        firstName: 'Logout',
        lastName: 'Test',
        email: 'logout@example.com',
        password: 'password',
        role: UserRole.HOMEOWNER
      });

      refreshToken = await tokenService.generateRefreshToken(user);
    });

    it('should successfully logout with valid refresh token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .send({ refreshToken });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logged out successfully');

      // Verify token is revoked
      const token = await refreshTokenRepository.findOne({ where: { token: refreshToken } });
      expect(token?.isRevoked).toBe(true);
    });
  });

  describe('POST /api/auth/logout-all', () => {
    let user: User;
    let accessToken: string;

    beforeEach(async () => {
      user = await userRepository.save({
        firstName: 'Multi',
        lastName: 'Device',
        email: 'multi@example.com',
        password: 'password',
        role: UserRole.HOMEOWNER
      });

      // Generate multiple refresh tokens
      await Promise.all([
        tokenService.generateRefreshToken(user),
        tokenService.generateRefreshToken(user),
        tokenService.generateRefreshToken(user)
      ]);

      accessToken = tokenService.generateAccessToken(user);
    });

    it('should logout from all devices', async () => {
      const response = await request(app)
        .post('/api/auth/logout-all')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logged out from all devices');

      // Verify all tokens are revoked
      const tokens = await refreshTokenRepository.find({ where: { userId: user.id } });
      expect(tokens.every(token => token.isRevoked)).toBe(true);
    });
  });
});
