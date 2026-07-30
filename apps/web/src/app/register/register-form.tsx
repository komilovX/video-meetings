'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  Description,
  FieldError,
  Form,
  InputGroup,
  Label,
  Spinner,
  TextField,
} from '@heroui/react';
import { registerAction, type RegisterState } from './actions';

const initialState: RegisterState = { error: null };

function VideoCameraIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 text-accent-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <rect height="12" rx="2.5" width="14" x="2.5" y="6" />
      <path d="m16.5 10.5 5-2.75v8.5l-5-2.75Z" strokeLinejoin="round" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path
        d="M3 7.5 12 13l9-5.5M4.5 5.5h15c.83 0 1.5.67 1.5 1.5v10c0 .83-.67 1.5-1.5 1.5h-15c-.83 0-1.5-.67-1.5-1.5V7c0-.83.67-1.5 1.5-1.5Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 text-muted"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path
        d="M7 10.5V7.75a5 5 0 0 1 10 0V10.5M6 10.5h12c.55 0 1 .45 1 1V19c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-7.5c0-.55.45-1 1-1Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path
        d="M2.5 12S5.7 5.5 12 5.5 21.5 12 21.5 12 18.3 18.5 12 18.5 2.5 12 2.5 12Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path
        d="M3 3l18 18M10.6 5.64A10.7 10.7 0 0 1 12 5.5c6.3 0 9.5 6.5 9.5 6.5a15 15 0 0 1-3.2 4.06M6.7 6.9A15.4 15.4 0 0 0 2.5 12s3.2 6.5 9.5 6.5a9.9 9.9 0 0 0 4.15-.9M9.9 10.1a2.75 2.75 0 0 0 3.9 3.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="relative flex w-full max-w-md flex-col items-center gap-6">
      <Link className="flex items-center gap-2.5 text-foreground" href="/">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-accent shadow-surface">
          <VideoCameraIcon />
        </span>
        <span className="text-lg font-semibold tracking-tight">
          Video Uchrashuvlar
        </span>
      </Link>

      <Card className="w-full">
        <Card.Header>
          <Card.Title className="text-xl">Roʻyxatdan oʻtish</Card.Title>
          <Card.Description>
            Video uchrashuvlardan foydalanish uchun hisob yarating
          </Card.Description>
        </Card.Header>
        <Form action={formAction}>
          <Card.Content>
            <div className="flex flex-col gap-4">
              <TextField
                autoFocus
                isRequired
                name="email"
                type="email"
                validate={(value) => {
                  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                    return 'Toʻgʻri email manzil kiriting';
                  }
                  return null;
                }}
              >
                <Label>Email</Label>
                <InputGroup>
                  <InputGroup.Prefix>
                    <MailIcon />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    autoComplete="email"
                    placeholder="email@example.com"
                  />
                </InputGroup>
                <FieldError />
              </TextField>

              <TextField
                isRequired
                minLength={8}
                name="password"
                type="password"
                validate={(value) => {
                  if (value.length < 8) {
                    return 'Parol kamida 8 ta belgidan iborat boʻlishi kerak';
                  }
                  return null;
                }}
              >
                <Label>Parol</Label>
                <InputGroup>
                  <InputGroup.Prefix>
                    <LockIcon />
                  </InputGroup.Prefix>
                  <InputGroup.Input
                    autoComplete="new-password"
                    placeholder="Kamida 8 ta belgi"
                    type={showPassword ? 'text' : 'password'}
                  />
                  <InputGroup.Suffix>
                    <Button
                      aria-label={
                        showPassword
                          ? 'Parolni yashirish'
                          : 'Parolni koʻrsatish'
                      }
                      isIconOnly
                      variant="ghost"
                      onPress={() => setShowPassword((value) => !value)}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </Button>
                  </InputGroup.Suffix>
                </InputGroup>
                <Description>
                  Kamida 8 ta belgidan iborat boʻlishi kerak
                </Description>
                <FieldError />
              </TextField>
            </div>

            {state.error ? (
              <Alert className="mt-4" status="danger">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Description>{state.error}</Alert.Description>
                </Alert.Content>
              </Alert>
            ) : null}
          </Card.Content>
          <Card.Footer className="mt-2 flex flex-col gap-3">
            <Button className="w-full" isPending={isPending} type="submit">
              {({ isPending: pending }) => (
                <>
                  {pending ? <Spinner color="current" size="sm" /> : null}
                  {pending ? 'Yuborilmoqda...' : 'Roʻyxatdan oʻtish'}
                </>
              )}
            </Button>
            <p className="text-center text-sm text-muted">
              Hisobingiz bormi?{' '}
              <Link
                className="font-medium text-accent underline underline-offset-2 hover:no-underline"
                href="/login"
              >
                Kirish
              </Link>
            </p>
          </Card.Footer>
        </Form>
      </Card>
    </div>
  );
}
