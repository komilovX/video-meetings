import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, API_URL } from '@/lib/api';

// The API guards recording content with a Bearer token, which a `<video>` /
// `<audio>` element cannot send. This route proxies the stream so the browser
// only needs the httpOnly session cookie.
const FORWARDED_RESPONSE_HEADERS = [
  'Content-Type',
  'Content-Length',
  'Content-Disposition',
  'Content-Range',
  'Accept-Ranges',
];

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; recordingId: string }> },
) {
  const { id, recordingId } = await params;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Autentifikatsiyadan oʻtilmagan.' },
      { status: 401 },
    );
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };

  // Media elements seek by asking for byte ranges; relay them so playback can
  // start before the whole file has been downloaded.
  const range = request.headers.get('Range');
  if (range) {
    headers.Range = range;
  }

  // `?download=true` makes the API answer with `Content-Disposition: attachment`
  // instead of `inline`, which is what turns the same URL into a file download.
  const download =
    new URL(request.url).searchParams.get('download') === 'true'
      ? '?download=true'
      : '';

  let response: Response;
  try {
    response = await fetch(
      `${API_URL}/meetings/${encodeURIComponent(id)}/recordings/${encodeURIComponent(recordingId)}/content${download}`,
      { headers, cache: 'no-store' },
    );
  } catch {
    return NextResponse.json(
      {
        message:
          'Serverga ulanib boʻlmadi. Backend ishga tushirilganiga ishonch hosil qiling.',
      },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) {
      responseHeaders.set(name, value);
    }
  }
  // The content is per-user authorised, so it must never land in a shared cache.
  responseHeaders.set('Cache-Control', 'private, no-store');

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}
