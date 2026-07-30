'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_TOKEN_COOKIE, API_URL } from '@/lib/api';

export type LoginState = {
  error: string | null;
};

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');

  let accessToken: string;

  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      if (response.status === 401) {
        return { error: 'Email yoki parol notoʻgʻri.' };
      }

      const body: { message?: string | string[] } = await response
        .json()
        .catch(() => ({}));
      const message = Array.isArray(body.message)
        ? body.message.join(' ')
        : body.message;

      return {
        error: message ?? 'Tizimga kirishda xatolik yuz berdi.',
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
