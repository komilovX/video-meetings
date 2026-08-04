import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Alert, Button, Card, Chip } from '@heroui/react';
import {
  ACCESS_TOKEN_COOKIE,
  API_URL,
  decodeAccessToken,
  type Meeting,
} from '@/lib/api';
import { logoutAction } from '../../actions';

export const metadata: Metadata = {
  title: 'Uchrashuv tafsilotlari',
  description: 'Uchrashuv haqida maʼlumot',
};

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

function ArrowLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <path
        d="M12.5 5.5 6 12l6.5 6.5M6.5 12H19"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatMeetingDate(dateString: string) {
  return new Intl.DateTimeFormat('uz-UZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString));
}

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!accessToken) {
    redirect('/login');
  }

  const user = decodeAccessToken(accessToken);
  if (!user) {
    redirect('/login');
  }

  let response: Response | null;
  try {
    response = await fetch(`${API_URL}/meetings/${id}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
  } catch {
    response = null;
  }

  let meeting: Meeting | null = null;
  let loadError = false;
  let meetingNotFound = false;

  if (!response) {
    loadError = true;
  } else if (response.status === 401) {
    redirect('/login');
  } else if (response.status === 404) {
    meetingNotFound = true;
  } else if (!response.ok) {
    loadError = true;
  } else {
    meeting = await response.json();
  }

  return (
    <div className="flex flex-1 flex-col bg-background-secondary">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2.5 text-foreground">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent shadow-surface">
            <VideoCameraIcon />
          </span>
          <span className="whitespace-nowrap text-base font-semibold tracking-tight">
            Video Uchrashuvlar
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="max-w-40 truncate text-sm text-muted sm:max-w-none">
            {user.email}
          </span>
          <form action={logoutAction}>
            <Button type="submit" variant="outline">
              Chiqish
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
        <Link
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
          href="/"
        >
          <ArrowLeftIcon />
          Uchrashuvlar roʻyxatiga qaytish
        </Link>

        {loadError ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                Uchrashuvni yuklab boʻlmadi. Backend ishga tushirilganiga
                ishonch hosil qiling.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        {meetingNotFound ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                Uchrashuv topilmadi yoki unga kirish huquqingiz yoʻq.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        {meeting ? (
          <Card className="w-full">
            <Card.Header>
              <Card.Title className="text-xl">{meeting.title}</Card.Title>
              <Card.Description>
                {formatMeetingDate(meeting.date)}
              </Card.Description>
            </Card.Header>
            <Card.Content>
              <h2 className="mb-3 text-sm font-medium text-muted">
                Ishtirokchilar
              </h2>
              {meeting.participants.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {meeting.participants.map((participant) => (
                    <Chip key={participant} size="sm" variant="soft">
                      {participant}
                    </Chip>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">Ishtirokchilar yoʻq.</p>
              )}
            </Card.Content>
          </Card>
        ) : null}
      </main>
    </div>
  );
}
