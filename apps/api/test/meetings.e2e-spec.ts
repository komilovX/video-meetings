import { randomUUID } from 'crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

interface AuthResponseBody {
  accessToken: string;
}

interface MeetingResponseBody {
  id: string;
  title: string;
  date: string;
  participants: string[];
  isOwner: boolean;
}

describe('Meetings (e2e)', () => {
  let app: INestApplication<App>;

  const validPassword = 'Str0ngP@ssword!';
  const uniqueEmail = () => `e2e-${randomUUID()}@example.com`;

  const validMeetingPayload = () => ({
    title: 'Sprint Planning',
    date: '2026-08-05T10:00:00.000Z',
    participants: ['alice@example.com', 'bob@example.com'],
  });

  const registerAndGetToken = async (): Promise<{
    email: string;
    accessToken: string;
  }> => {
    const email = uniqueEmail();
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password: validPassword })
      .expect(201);

    return { email, accessToken: (res.body as AuthResponseBody).accessToken };
  };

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

  describe('/meetings (POST)', () => {
    it('creates a new meeting for the authenticated user', async () => {
      const { accessToken } = await registerAndGetToken();
      const payload = validMeetingPayload();

      const res = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(201);

      const body = res.body as MeetingResponseBody;
      expect(typeof body.id).toBe('string');
      expect(body.title).toBe(payload.title);
      expect(new Date(body.date).toISOString()).toBe(payload.date);
      expect(body.participants).toEqual(payload.participants);
    });

    it('rejects the request when no access token is provided', () => {
      return request(app.getHttpServer())
        .post('/meetings')
        .send(validMeetingPayload())
        .expect(401);
    });

    it('rejects a missing title', async () => {
      const { accessToken } = await registerAndGetToken();
      const { title, ...rest } = validMeetingPayload();
      void title;

      return request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(rest)
        .expect(400);
    });

    it('rejects a missing date', async () => {
      const { accessToken } = await registerAndGetToken();
      const { date, ...rest } = validMeetingPayload();
      void date;

      return request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(rest)
        .expect(400);
    });

    it('rejects a non-array participants field', async () => {
      const { accessToken } = await registerAndGetToken();
      const payload = {
        ...validMeetingPayload(),
        participants: 'not-an-array',
      };

      return request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(400);
    });
  });

  describe('/meetings (GET)', () => {
    it("returns only the authenticated user's meetings", async () => {
      const owner = await registerAndGetToken();
      const otherUser = await registerAndGetToken();

      const created = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send(validMeetingPayload())
        .expect(201);

      await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${otherUser.accessToken}`)
        .send(validMeetingPayload())
        .expect(201);

      const res = await request(app.getHttpServer())
        .get('/meetings')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .expect(200);

      const body = res.body as MeetingResponseBody[];
      expect(Array.isArray(body)).toBe(true);
      expect(body).toHaveLength(1);
      expect(body[0].id).toBe((created.body as MeetingResponseBody).id);
    });

    it('returns an empty list for a user with no meetings', async () => {
      const { accessToken } = await registerAndGetToken();

      const res = await request(app.getHttpServer())
        .get('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('rejects the request when no access token is provided', () => {
      return request(app.getHttpServer()).get('/meetings').expect(401);
    });
  });

  describe('/meetings/:id (GET)', () => {
    it('returns the meeting matching the given id', async () => {
      const { accessToken } = await registerAndGetToken();
      const payload = validMeetingPayload();

      const created = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(payload)
        .expect(201);

      const meetingId = (created.body as MeetingResponseBody).id;

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body = res.body as MeetingResponseBody;
      expect(body.id).toBe(meetingId);
      expect(body.title).toBe(payload.title);
      expect(body.isOwner).toBe(true);
    });

    it('returns 404 when the meeting does not exist', async () => {
      const { accessToken } = await registerAndGetToken();

      return request(app.getHttpServer())
        .get(`/meetings/${randomUUID()}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects the request when no access token is provided', async () => {
      const { accessToken } = await registerAndGetToken();

      const created = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(validMeetingPayload())
        .expect(201);

      const meetingId = (created.body as MeetingResponseBody).id;

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}`)
        .expect(401);
    });

    it('allows a participant to view the meeting', async () => {
      const owner = await registerAndGetToken();
      const participant = await registerAndGetToken();
      const payload = {
        ...validMeetingPayload(),
        participants: [participant.email],
      };

      const created = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send(payload)
        .expect(201);

      const meetingId = (created.body as MeetingResponseBody).id;

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}`)
        .set('Authorization', `Bearer ${participant.accessToken}`)
        .expect(200);

      const body = res.body as MeetingResponseBody;
      expect(body.id).toBe(meetingId);
      expect(body.isOwner).toBe(false);
    });

    it('returns 404 for a user who is neither the owner nor a participant', async () => {
      const owner = await registerAndGetToken();
      const outsider = await registerAndGetToken();

      const created = await request(app.getHttpServer())
        .post('/meetings')
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .send(validMeetingPayload())
        .expect(201);

      const meetingId = (created.body as MeetingResponseBody).id;

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}`)
        .set('Authorization', `Bearer ${outsider.accessToken}`)
        .expect(404);
    });
  });
});
