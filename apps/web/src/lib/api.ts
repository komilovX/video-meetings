export const API_URL = process.env.API_URL ?? 'http://localhost:3001';

export const ACCESS_TOKEN_COOKIE = 'accessToken';

export interface Meeting {
  id: string;
  title: string;
  date: string;
  participants: string[];
  isOwner: boolean;
}

export interface Recording {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploaderEmail: string;
}

// Which recording is open in the player is kept in the URL under this name, so
// a page reload (or a shared link) reopens the same file. Both the server page
// that reads it and the list component that writes it live off this constant.
export const RECORDING_PLAY_PARAM = 'play';

export function getMeetingRecordings(meetingId: string, accessToken: string) {
  return fetch(
    `${API_URL}/meetings/${encodeURIComponent(meetingId)}/recordings`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    },
  );
}

export function formatMeetingDate(dateString: string) {
  return new Intl.DateTimeFormat('uz-UZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    // Pinned so a client component renders the same string the server did —
    // otherwise the server's timezone and the browser's disagree and React
    // reports a hydration mismatch.
    timeZone: 'Asia/Tashkent',
  }).format(new Date(dateString));
}

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'];

export function formatFileSize(bytes: number) {
  if (bytes <= 0) {
    return '0 B';
  }

  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    FILE_SIZE_UNITS.length - 1,
  );
  const value = bytes / 1024 ** exponent;

  return `${exponent === 0 ? value : value.toFixed(1)} ${FILE_SIZE_UNITS[exponent]}`;
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
}

export function decodeAccessToken(token: string): AccessTokenPayload | null {
  try {
    const payload = token.split('.')[1];
    const json = Buffer.from(payload, 'base64url').toString('utf-8');
    const parsed: unknown = JSON.parse(json);

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as AccessTokenPayload).sub === 'string' &&
      typeof (parsed as AccessTokenPayload).email === 'string'
    ) {
      return parsed as AccessTokenPayload;
    }

    return null;
  } catch {
    return null;
  }
}
