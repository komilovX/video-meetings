import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { diskStorage } from 'multer';

export const RECORDINGS_UPLOAD_DIR =
  process.env.RECORDINGS_UPLOAD_DIR ??
  join(process.cwd(), 'uploads', 'recordings');

export const recordingsStorage = diskStorage({
  destination: (_req, _file, callback) => {
    if (!existsSync(RECORDINGS_UPLOAD_DIR)) {
      mkdirSync(RECORDINGS_UPLOAD_DIR, { recursive: true });
    }
    callback(null, RECORDINGS_UPLOAD_DIR);
  },
  filename: (_req, file, callback) => {
    callback(null, `${randomUUID()}${extname(file.originalname)}`);
  },
});
