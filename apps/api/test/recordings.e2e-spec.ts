import { randomUUID } from 'crypto';
import { readdirSync } from 'fs';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { RECORDINGS_UPLOAD_DIR } from './../src/recordings/recordings.storage';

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

interface RecordingListItemResponseBody {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploaderEmail: string;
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

  const createMeeting = async (
    accessToken: string,
    participants: string[] = [],
  ): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/meetings')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        title: 'Sprint Planning',
        date: '2026-08-05T10:00:00.000Z',
        participants,
      })
      .expect(201);

    return (res.body as MeetingResponseBody).id;
  };

  const uploadRecording = (
    meetingId: string,
    accessToken: string,
  ): request.Test =>
    request(app.getHttpServer())
      .post(`/meetings/${meetingId}/recordings`)
      .set('Authorization', `Bearer ${accessToken}`)
      .attach('file', Buffer.from('fake video content'), {
        filename: 'clip.mp4',
        contentType: 'video/mp4',
      });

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

  describe('/meetings/:meetingId/recordings (GET)', () => {
    it('lists recordings for the meeting owner', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      await uploadRecording(meetingId, accessToken).expect(201);

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body = res.body as RecordingListItemResponseBody[];
      expect(body).toHaveLength(1);
      expect(body[0].originalName).toBe('clip.mp4');
      expect(body[0].mimeType).toBe('video/mp4');
      expect(body[0].size).toBeGreaterThan(0);
      expect(typeof body[0].createdAt).toBe('string');
    });

    it('lists recordings for a meeting participant', async () => {
      const owner = await registerAndGetToken();
      const participant = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken, [
        participant.email,
      ]);
      await uploadRecording(meetingId, owner.accessToken).expect(201);

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${participant.accessToken}`)
        .expect(200);

      const body = res.body as RecordingListItemResponseBody[];
      expect(body).toHaveLength(1);
      expect(body[0].uploaderEmail).toBe(owner.email);
    });

    it('rejects listing for a user who is neither owner nor participant', async () => {
      const owner = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken);
      const stranger = await registerAndGetToken();

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${stranger.accessToken}`)
        .expect(404);
    });

    it('rejects listing recordings for a meeting that does not exist', async () => {
      const { accessToken } = await registerAndGetToken();

      return request(app.getHttpServer())
        .get(`/meetings/${randomUUID()}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects the request when no access token is provided', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .expect(401);
    });
  });

  describe('/meetings/:meetingId/recordings/:id/content (GET)', () => {
    const uploadAndGetId = async (
      meetingId: string,
      accessToken: string,
    ): Promise<string> => {
      const res = await uploadRecording(meetingId, accessToken).expect(201);
      return (res.body as RecordingResponseBody).id;
    };

    it('streams the file inline for the meeting owner', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.headers['content-type']).toBe('video/mp4');
      expect(res.headers['content-disposition']).toContain('inline');
      expect(res.headers['content-disposition']).toContain('clip.mp4');
      expect((res.body as Buffer).toString()).toBe('fake video content');
    });

    it('streams the file as an attachment when download=true', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      const res = await request(app.getHttpServer())
        .get(
          `/meetings/${meetingId}/recordings/${recordingId}/content?download=true`,
        )
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.headers['content-disposition']).toContain('attachment');
      expect(res.headers['content-disposition']).toContain('clip.mp4');
    });

    it('streams the file inline when download=false', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      const res = await request(app.getHttpServer())
        .get(
          `/meetings/${meetingId}/recordings/${recordingId}/content?download=false`,
        )
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.headers['content-disposition']).toContain('inline');
    });

    it('allows a meeting participant to view the content', async () => {
      const owner = await registerAndGetToken();
      const participant = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken, [
        participant.email,
      ]);
      const recordingId = await uploadAndGetId(meetingId, owner.accessToken);

      const res = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .set('Authorization', `Bearer ${participant.accessToken}`)
        .expect(200);

      expect((res.body as Buffer).toString()).toBe('fake video content');
    });

    it('rejects a user who is neither owner nor participant', async () => {
      const owner = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken);
      const recordingId = await uploadAndGetId(meetingId, owner.accessToken);
      const stranger = await registerAndGetToken();

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .set('Authorization', `Bearer ${stranger.accessToken}`)
        .expect(404);
    });

    it('rejects a recording that does not exist', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${randomUUID()}/content`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects the request when no access token is provided', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      return request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .expect(401);
    });

    it('strips control characters from the filename in Content-Disposition', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      // Some multipart clients percent-encode control characters before they
      // reach the server, so simulate a stored name that already contains raw
      // CR/LF (e.g. from a client that doesn't sanitize) via a direct DB write.
      const prisma = app.get(PrismaService);
      await prisma.recording.update({
        where: { id: recordingId },
        data: { originalName: 'clip\r\nX-Injected: evil.mp4' },
      });

      const contentRes = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const disposition = contentRes.headers['content-disposition'];
      expect(disposition).not.toContain('\r');
      expect(disposition).not.toContain('\n');
      expect(disposition).toContain('clipX-Injected: evil.mp4');
    });
  });

  describe('/meetings/:meetingId/recordings/:id (DELETE)', () => {
    const uploadAndGetId = async (
      meetingId: string,
      accessToken: string,
    ): Promise<string> => {
      const res = await uploadRecording(meetingId, accessToken).expect(201);
      return (res.body as RecordingResponseBody).id;
    };

    it('deletes the recording and its file for the meeting owner', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);
      const fileCountBefore = readdirSync(RECORDINGS_UPLOAD_DIR).length;

      await request(app.getHttpServer())
        .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      expect(readdirSync(RECORDINGS_UPLOAD_DIR)).toHaveLength(
        fileCountBefore - 1,
      );

      const listRes = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(listRes.body as RecordingListItemResponseBody[]).toHaveLength(0);

      await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings/${recordingId}/content`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects deletion from a user who is not the meeting owner', async () => {
      const owner = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken);
      const recordingId = await uploadAndGetId(meetingId, owner.accessToken);
      const stranger = await registerAndGetToken();

      await request(app.getHttpServer())
        .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
        .set('Authorization', `Bearer ${stranger.accessToken}`)
        .expect(403);

      const listRes = await request(app.getHttpServer())
        .get(`/meetings/${meetingId}/recordings`)
        .set('Authorization', `Bearer ${owner.accessToken}`)
        .expect(200);
      expect(listRes.body as RecordingListItemResponseBody[]).toHaveLength(1);
    });

    it('rejects deletion from a meeting participant who is not the owner', async () => {
      const owner = await registerAndGetToken();
      const participant = await registerAndGetToken();
      const meetingId = await createMeeting(owner.accessToken, [
        participant.email,
      ]);
      const recordingId = await uploadAndGetId(meetingId, owner.accessToken);

      return request(app.getHttpServer())
        .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
        .set('Authorization', `Bearer ${participant.accessToken}`)
        .expect(403);
    });

    it('rejects deletion of a recording that does not exist', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);

      return request(app.getHttpServer())
        .delete(`/meetings/${meetingId}/recordings/${randomUUID()}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects deletion for a meeting that does not exist', async () => {
      const { accessToken } = await registerAndGetToken();

      return request(app.getHttpServer())
        .delete(`/meetings/${randomUUID()}/recordings/${randomUUID()}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('rejects the request when no access token is provided', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      return request(app.getHttpServer())
        .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
        .expect(401);
    });

    it('returns 404 instead of 500 for a concurrent double delete', async () => {
      const { accessToken } = await registerAndGetToken();
      const meetingId = await createMeeting(accessToken);
      const recordingId = await uploadAndGetId(meetingId, accessToken);

      const [first, second] = await Promise.all([
        request(app.getHttpServer())
          .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
          .set('Authorization', `Bearer ${accessToken}`),
        request(app.getHttpServer())
          .delete(`/meetings/${meetingId}/recordings/${recordingId}`)
          .set('Authorization', `Bearer ${accessToken}`),
      ]);

      const statuses = [first.status, second.status].sort();
      expect(statuses).toEqual([204, 404]);
    });
  });
});
