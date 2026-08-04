import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { extname, join } from 'path';
import { diskStorage } from 'multer';

export const RECORDINGS_UPLOAD_DIR =
  process.env.RECORDINGS_UPLOAD_DIR ??
  join(process.cwd(), 'uploads', 'recordings');

mkdirSync(RECORDINGS_UPLOAD_DIR, { recursive: true });

export const recordingsStorage = diskStorage({
  destination: RECORDINGS_UPLOAD_DIR,
  filename: (_req, file, callback) => {
    callback(null, `${randomUUID()}${extname(file.originalname)}`);
  },
});
