import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Alert, Button, Card, Chip, EmptyState } from '@heroui/react';
import {
  ACCESS_TOKEN_COOKIE,
  API_URL,
  decodeAccessToken,
  type Meeting,
} from '@/lib/api';
import { logoutAction } from './actions';

export const metadata: Metadata = {
  title: 'Uchrashuvlar',
  description: 'Video uchrashuvlaringiz roʻyxati',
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

function formatMeetingDate(dateString: string) {
  return new Intl.DateTimeFormat('uz-UZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateString));
}

function MeetingCard({ meeting }: { meeting: Meeting }) {
  return (
    <Link className="block" href={`/meetings/${meeting.id}`}>
      <Card className="w-full transition-colors hover:border-accent/50">
        <Card.Header>
          <Card.Title className="text-base">{meeting.title}</Card.Title>
          <Card.Description>{formatMeetingDate(meeting.date)}</Card.Description>
        </Card.Header>
        {meeting.participants.length > 0 ? (
          <Card.Content>
            <div className="flex flex-wrap gap-2">
              {meeting.participants.map((participant) => (
                <Chip key={participant} size="sm" variant="soft">
                  {participant}
                </Chip>
              ))}
            </div>
          </Card.Content>
        ) : null}
      </Card>
    </Link>
  );
}

export default async function HomePage() {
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
    response = await fetch(`${API_URL}/meetings`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
  } catch {
    response = null;
  }

  let meetings: Meeting[] = [];
  let loadError = false;

  if (!response) {
    loadError = true;
  } else if (response.status === 401) {
    redirect('/login');
  } else if (!response.ok) {
    loadError = true;
  } else {
    meetings = await response.json();
  }

  const sortedMeetings = [...meetings].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
  const recentMeetings = sortedMeetings.slice(0, 3);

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

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10">
        {loadError ? (
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                Uchrashuvlar roʻyxatini yuklab boʻlmadi. Backend ishga
                tushirilganiga ishonch hosil qiling.
              </Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        {!loadError && recentMeetings.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Soʻnggi 3 ta uchrashuv
            </h2>
            <div className="flex flex-col gap-3">
              {recentMeetings.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            Barcha uchrashuvlar
          </h2>
          {!loadError && sortedMeetings.length === 0 ? (
            <EmptyState>Hali uchrashuvlar mavjud emas.</EmptyState>
          ) : null}
          {!loadError && sortedMeetings.length > 0 ? (
            <div className="flex flex-col gap-3">
              {sortedMeetings.map((meeting) => (
                <MeetingCard key={meeting.id} meeting={meeting} />
              ))}
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
