import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, API_URL } from '@/lib/api';

// The API authorises deletion with a Bearer token, which only the server can
// read out of the httpOnly session cookie — so the browser goes through this
// proxy instead of calling the API directly.
export async function DELETE(
  _request: Request,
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

  let response: Response;
  try {
    response = await fetch(
      `${API_URL}/meetings/${encodeURIComponent(id)}/recordings/${encodeURIComponent(recordingId)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      },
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

  // A successful delete answers 204, and a `Response` with that status may not
  // carry a body — passing even an empty string throws.
  if (response.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const body = await response.text();
  return new NextResponse(body, {
    status: response.status,
    headers: {
      'Content-Type':
        response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}
