export const ALLOWED_RECORDING_MIME_TYPES = /^(video|audio)\//;

// Postgres `Int` (used for Recording.size) is a signed 32-bit integer.
const MAX_POSTGRES_INT4 = 2147483647;

export const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024;

export function getMaxRecordingUploadSizeBytes(): number {
  const configured = Number(process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES);
  const value = configured > 0 ? configured : DEFAULT_MAX_UPLOAD_SIZE_BYTES;
  return Math.min(value, MAX_POSTGRES_INT4);
}
