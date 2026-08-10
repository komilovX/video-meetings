import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, API_URL } from '@/lib/api';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!accessToken) {
    return NextResponse.json(
      { message: 'Autentifikatsiyadan oʻtilmagan.' },
      { status: 401 },
    );
  }

  const incomingFormData = await request.formData();
  const file = incomingFormData.get('file');

  if (!(file instanceof Blob)) {
    return NextResponse.json({ message: 'Fayl topilmadi.' }, { status: 400 });
  }

  const outgoingFormData = new FormData();
  outgoingFormData.append(
    'file',
    file,
    file instanceof File ? file.name : undefined,
  );

  let response: Response;
  try {
    response = await fetch(
      `${API_URL}/meetings/${encodeURIComponent(id)}/recordings`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: outgoingFormData,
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

  const body = await response.text();
  return new NextResponse(body, {
    status: response.status,
    headers: {
      'Content-Type':
        response.headers.get('Content-Type') ?? 'application/json',
    },
  });
}
