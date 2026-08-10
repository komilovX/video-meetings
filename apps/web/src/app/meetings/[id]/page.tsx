import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Alert, Card, Chip } from '@heroui/react';
import {
  ACCESS_TOKEN_COOKIE,
  API_URL,
  RECORDING_PLAY_PARAM,
  decodeAccessToken,
  formatMeetingDate,
  getMeetingRecordings,
  type Meeting,
  type Recording,
} from '@/lib/api';
import { AppHeader } from '@/components/app-header';
import { RecordingUpload } from '@/components/recording-upload';
import { RecordingsList } from '@/components/recordings-list';

export const metadata: Metadata = {
  title: 'Uchrashuv tafsilotlari',
  description: 'Uchrashuv haqida maʼlumot',
};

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

export default async function MeetingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;

  // Which recording the player was on is carried in the URL, so a reload
  // renders it open server-side instead of collapsing the list.
  const playParam = (await searchParams)[RECORDING_PLAY_PARAM];
  const openRecordingId = typeof playParam === 'string' ? playParam : null;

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
    response = await fetch(`${API_URL}/meetings/${encodeURIComponent(id)}`, {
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
    try {
      meeting = await response.json();
    } catch {
      loadError = true;
    }
  }

  let recordings: Recording[] = [];
  let recordingsLoadError = false;

  if (meeting) {
    try {
      const recordingsResponse = await getMeetingRecordings(
        meeting.id,
        accessToken,
      );
      if (recordingsResponse.ok) {
        recordings = await recordingsResponse.json();
      } else {
        recordingsLoadError = true;
      }
    } catch {
      recordingsLoadError = true;
    }
  }

  return (
    <div className="flex flex-1 flex-col bg-background-secondary">
      <AppHeader userEmail={user.email} />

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

        {meeting ? (
          <Card className="w-full">
            <Card.Header>
              <Card.Title className="text-base">Fayllar</Card.Title>
              <Card.Description>
                Uchrashuvga yuklangan video va audio yozuvlar.
              </Card.Description>
            </Card.Header>
            <Card.Content>
              {recordingsLoadError ? (
                <Alert status="danger">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Description>
                      Fayllar roʻyxatini yuklab boʻlmadi.
                    </Alert.Description>
                  </Alert.Content>
                </Alert>
              ) : (
                <RecordingsList
                  isOwner={meeting.isOwner}
                  meetingId={meeting.id}
                  openRecordingId={openRecordingId}
                  recordings={recordings}
                />
              )}
            </Card.Content>
          </Card>
        ) : null}

        {meeting?.isOwner ? (
          <Card className="w-full">
            <Card.Header>
              <Card.Title className="text-base">Yozuv yuklash</Card.Title>
              <Card.Description>
                Uchrashuv video yoki audio yozuvini yuklang.
              </Card.Description>
            </Card.Header>
            <Card.Content>
              <RecordingUpload meetingId={meeting.id} />
            </Card.Content>
          </Card>
        ) : null}
      </main>
    </div>
  );
}
