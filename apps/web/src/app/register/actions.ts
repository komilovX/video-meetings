'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_TOKEN_COOKIE, API_URL } from '@/lib/api';

export type RegisterState = {
  error: string | null;
};

export async function registerAction(
  _prevState: RegisterState,
  formData: FormData,
): Promise<RegisterState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');

  let accessToken: string;

  try {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      if (response.status === 409) {
        return { error: 'Bu email allaqachon roʻyxatdan oʻtgan.' };
      }

      const body: { message?: string | string[] } = await response
        .json()
        .catch(() => ({}));
      const message = Array.isArray(body.message)
        ? body.message.join(' ')
        : body.message;

      return {
        error: message ?? 'Roʻyxatdan oʻtishda xatolik yuz berdi.',
      };
    }

    ({ accessToken } = await response.json());
  } catch {
    return {
      error:
        'Serverga ulanib boʻlmadi. Backend ishga tushirilganiga ishonch hosil qiling.',
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 15 * 60,
  });

  redirect('/');
}
