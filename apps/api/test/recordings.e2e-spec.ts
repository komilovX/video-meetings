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
}

interface RecordingResponseBody {
  id: string;
  meetingId: string;
  originalName: string;
  mimeType: string;
  size: number;
}

describe('Recordings (e2e)', () => {
  let app: INestApplication<App>;

  const validPassword = 'Str0ngP@ssword!';
  const uniqueEmail = () => `e2e-${randomUUID()}@example.com`;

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

  const createMeeting = async (accessToken: string): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/meetings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Sprint Planning',
        date: '2026-08-05T10:00:00.000Z',
        participants: [],
      })
      .expect(201);

    return (res.body as MeetingResponseBody).id;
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

  describe('/meetings/:meetingId/recordings (POST)', () => {
    it('uploads a recording for the meeting owner', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      const res = await request(app.getHttpServer())
        .post(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', Buffer.from('fake video content'), {
          filename: 'clip.mp4',
          contentType: 'video/mp4',
        })
        .expect(201);

      const body = res.body as RecordingResponseBody;
      expect(typeof body.id).toBe('string');
      expect(body.meetingId).toBe(meetingId);
      expect(body.originalName).toBe('clip.mp4');
      expect(body.mimeType).toBe('video/mp4');
      expect(body.size).toBeGreaterThan(0);
    });

    it('rejects the request when no access token is provided', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      return request(app.getHttpServer())
        .post(`/meetings/${meetingId}/recordings`)
        .attach('file', Buffer.from('fake video content'), {
          filename: 'clip.mp4',
          contentType: 'video/mp4',
        })
        .expect(401);
    });

    it('rejects a disallowed file type', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      return request(app.getHttpServer())
        .post(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', Buffer.from('not a video'), {
          filename: 'notes.txt',
          contentType: 'text/plain',
        })
        .expect(400);
    });

    it('rejects a file larger than the configured maximum size', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      const originalMax = process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES;
      process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES = '10';

      try {
        await request(app.getHttpServer())
          .post(`/meetings/${meetingId}/recordings`)
          .set('Authorization', `Bearer ${accessToken}`)
          .attach('file', Buffer.from('this payload is longer than 10 bytes'), {
            filename: 'clip.mp4',
            contentType: 'video/mp4',
          })
          .expect(400);
      } finally {
        if (originalMax === undefined) {
          delete process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES;
        } else {
          process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES = originalMax;
        }
      }
    });

    it('rejects an upload attempt from a user who is not the meeting owner', async () => {
      const owner = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken);
      const stranger = await registerAndGetToken();

      return request(app.getHttpServer())
        .post(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${stranger.accessToken}`)
        .attach('file', Buffer.from('fake video content'), {
          filename: 'clip.mp4',
          contentType: 'video/mp4',
        })
        .expect(403);
    });

    it('rejects an upload for a meeting that does not exist', async () => {
      const { accessToken } = await registerAndGetToken();

      return request(app.getHttpServer())
        .post(`/meetings/${randomUUID()}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', Buffer.from('fake video content'), {
          filename: 'clip.mp4',
          contentType: 'video/mp4',
        })
        .expect(404);
    });
  });
});
