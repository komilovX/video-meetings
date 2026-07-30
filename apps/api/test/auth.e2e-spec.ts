import { randomUUID } from 'crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

interface AuthResponseBody {
  accessToken: string;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  const validPassword = 'Str0ngP@ssword!';
  const uniqueEmail = () => `e2e-${randomUUID()}@example.com`;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/auth/register (POST)', () => {
    it('creates a new user and returns a JWT access token', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: uniqueEmail(), password: validPassword })
        .expect(201);

      const body = res.body as AuthResponseBody;
      expect(typeof body.accessToken).toBe('string');
      expect(body.accessToken.split('.')).toHaveLength(3);
      expect(res.body).not.toHaveProperty('password');
    });

    it('rejects registration when the email is already taken', async () => {
      const email = uniqueEmail();

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password: validPassword })
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password: validPassword })
        .expect(409);
    });

    it('rejects an invalid email', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: 'not-an-email', password: validPassword })
        .expect(400);
    });

    it('rejects a missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({ email: uniqueEmail() })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('returns a JWT access token for an existing user with correct credentials', async () => {
      const email = uniqueEmail();

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password: validPassword })
        .expect(201);

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: validPassword })
        .expect(200);

      const body = res.body as AuthResponseBody;
      expect(typeof body.accessToken).toBe('string');
      expect(body.accessToken.split('.')).toHaveLength(3);
    });

    it('rejects login for a user that does not exist, and does not create one', async () => {
      const email = uniqueEmail();

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: validPassword })
        .expect(401);

      // Login must never create an account, so the email is still free.
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password: validPassword })
        .expect(201);
    });

    it('rejects an incorrect password for an existing user', async () => {
      const email = uniqueEmail();

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ email, password: validPassword })
        .expect(201);

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email, password: 'WrongPassword123!' })
        .expect(401);
    });
  });
});
