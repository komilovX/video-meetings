'use client';

import { useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  AlertDialog,
  Button,
  Spinner,
  buttonVariants,
} from '@heroui/react';
import {
  RECORDING_PLAY_PARAM,
  formatFileSize,
  formatMeetingDate,
  type Recording,
} from '@/lib/api';

function recordingContentHref(meetingId: string, recordingId: string) {
  return `/meetings/${encodeURIComponent(meetingId)}/recordings/${encodeURIComponent(recordingId)}/content`;
}

function VideoIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <rect height="12" rx="2" strokeLinejoin="round" width="12" x="3" y="6" />
      <path
        d="m15 12 5.2-3.1a.5.5 0 0 1 .8.4v5.4a.5.5 0 0 1-.8.4L15 12Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AudioIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <path
        d="M12 4v10.5M12 4l6-1.5V13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9.5" cy="16.5" r="2.5" />
      <circle cx="15.5" cy="15" r="2.5" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <path
        d="M8 3h6l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14 3v4h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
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
        d="M8 5.5a.5.5 0 0 1 .76-.43l10 6.5a.5.5 0 0 1 0 .86l-10 6.5a.5.5 0 0 1-.76-.43V5.5Z"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  );
}

function DownloadIcon() {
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
        d="M12 4v11m0 0 4-4m-4 4-4-4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M5 18.5h14" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      viewBox="0 0 24 24"
    >
      <path d="M4 7h16" strokeLinecap="round" />
      <path
        d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 7h11l-.8 11.6a1.5 1.5 0 0 1-1.5 1.4H8.8a1.5 1.5 0 0 1-1.5-1.4L6.5 7Z"
        strokeLinejoin="round"
      />
      <path d="M10.5 11v5M13.5 11v5" strokeLinecap="round" />
    </svg>
  );
}

function RecordingIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith('video/')) {
    return <VideoIcon />;
  }

  if (mimeType.startsWith('audio/')) {
    return <AudioIcon />;
  }

  return <FileIcon />;
}

function isPlayable(mimeType: string) {
  return mimeType.startsWith('video/') || mimeType.startsWith('audio/');
}

function RecordingPlayer({
  autoPlay,
  meetingId,
  recording,
}: {
  autoPlay: boolean;
  meetingId: string;
  recording: Recording;
}) {
  const [hasError, setHasError] = useState(false);

  const source = recordingContentHref(meetingId, recording.id);

  if (hasError) {
    return (
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Description>
            Bu faylni brauzerda ijro etib boʻlmadi — format
            qoʻllab-quvvatlanmasligi yoki fayl yuklanmagan boʻlishi mumkin.
          </Alert.Description>
        </Alert.Content>
      </Alert>
    );
  }

  // `preload="metadata"` keeps the list light: only the duration is fetched
  // until the user actually starts playback.
  if (recording.mimeType.startsWith('video/')) {
    return (
      <video
        autoPlay={autoPlay}
        className="aspect-video w-full rounded-lg bg-black"
        controls
        onError={() => setHasError(true)}
        preload="metadata"
        src={source}
      />
    );
  }

  return (
    <audio
      autoPlay={autoPlay}
      className="w-full"
      controls
      onError={() => setHasError(true)}
      preload="metadata"
      src={source}
    />
  );
}

// The API answers in English; map by status instead of translating its text, so
// a reworded backend message can never leak into the UI untranslated.
const DELETE_ERROR_MESSAGES: Record<number, string> = {
  401: 'Sessiya tugagan. Qaytadan tizimga kiring.',
  403: 'Faqat uchrashuv egasi yozuvni oʻchira oladi.',
  502: 'Serverga ulanib boʻlmadi. Backend ishga tushirilganiga ishonch hosil qiling.',
};

function RecordingDeleteButton({
  meetingId,
  recording,
  onDeleted,
}: {
  meetingId: string;
  recording: Recording;
  onDeleted: (recording: Recording) => void;
}) {
  const descriptionId = useId();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function deleteRecording() {
    setIsDeleting(true);
    setErrorMessage(null);

    let response: Response;
    try {
      response = await fetch(
        `/meetings/${encodeURIComponent(meetingId)}/recordings/${encodeURIComponent(recording.id)}`,
        { method: 'DELETE' },
      );
    } catch {
      setIsDeleting(false);
      setErrorMessage(
        'Tarmoq xatosi yuz berdi. Internet aloqangizni tekshirib, qaytadan urinib koʻring.',
      );
      return;
    }

    setIsDeleting(false);

    // 404 means somebody else already deleted it — the state the user asked
    // for, so treat it as success rather than an error to retry.
    if (response.ok || response.status === 404) {
      setIsConfirmOpen(false);
      onDeleted(recording);
      return;
    }

    // The dialog stays open on failure: the message lands next to the button
    // that failed, and pressing it again is the retry.
    setErrorMessage(
      DELETE_ERROR_MESSAGES[response.status] ??
        'Faylni oʻchirishda xatolik yuz berdi. Keyinroq qaytadan urinib koʻring.',
    );
  }

  return (
    <AlertDialog.Root
      isOpen={isConfirmOpen}
      // Deleting is irreversible, so the dialog stays put while the request is
      // in flight — no closing it by Escape or by pressing the trigger.
      onOpenChange={(isOpen) => {
        if (isDeleting) {
          return;
        }
        setErrorMessage(null);
        setIsConfirmOpen(isOpen);
      }}
    >
      <Button
        aria-label={`Oʻchirish: ${recording.originalName}`}
        className="gap-1.5"
        variant="danger-soft"
      >
        <TrashIcon />
        Oʻchirish
      </Button>

      <AlertDialog.Backdrop isKeyboardDismissDisabled={false}>
        <AlertDialog.Container size="sm">
          <AlertDialog.Dialog aria-describedby={descriptionId}>
            <AlertDialog.Header>
              <AlertDialog.Icon status="danger" />
              <AlertDialog.Heading>Fayl oʻchirilsinmi?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body className="flex flex-col gap-3">
              <p className="text-sm break-words text-muted" id={descriptionId}>
                «{recording.originalName}» butunlay oʻchiriladi. Bu amalni ortga
                qaytarib boʻlmaydi.
              </p>
              {errorMessage ? (
                <Alert role="alert" status="danger">
                  <Alert.Indicator />
                  <Alert.Content>
                    <Alert.Description>{errorMessage}</Alert.Description>
                  </Alert.Content>
                </Alert>
              ) : null}
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button
                isDisabled={isDeleting}
                onPress={() => setIsConfirmOpen(false)}
                variant="tertiary"
              >
                Bekor qilish
              </Button>
              <Button
                className="gap-1.5"
                isDisabled={isDeleting}
                onPress={deleteRecording}
                variant="danger"
              >
                {isDeleting ? <Spinner color="current" size="sm" /> : null}
                {isDeleting
                  ? 'Oʻchirilmoqda...'
                  : errorMessage
                    ? 'Qayta urinish'
                    : 'Oʻchirish'}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog.Root>
  );
}

export function RecordingsList({
  meetingId,
  recordings,
  isOwner = false,
  openRecordingId = null,
}: {
  meetingId: string;
  recordings: Recording[];
  isOwner?: boolean;
  openRecordingId?: string | null;
}) {
  const router = useRouter();
  // Only one recording plays at a time — opening another closes the previous
  // player, so two files never overlap on the same page.
  //
  // The open player is seeded from `?play=<id>` in the URL, which is what makes
  // it survive a reload: the server already renders the player open, so the
  // restored state is in the first paint instead of appearing a frame later.
  // An id that no longer exists (or was never playable) is ignored — the URL
  // outlives the file it points at.
  const [playingId, setPlayingId] = useState<string | null>(() =>
    recordings.some(
      (recording) =>
        recording.id === openRecordingId && isPlayable(recording.mimeType),
    )
      ? openRecordingId
      : null,
  );
  // A reload restores which file is open, but must not start playing it on its
  // own — only pressing "Ijro etish" does that.
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [deletedName, setDeletedName] = useState<string | null>(null);

  // Mirror the open player into the URL so a reload can restore it. The native
  // history API is used instead of `router.replace` on purpose: a router
  // navigation re-renders the server component and remounts the player, which
  // would interrupt playback on every open/close.
  useEffect(() => {
    const url = new URL(window.location.href);

    if (url.searchParams.get(RECORDING_PLAY_PARAM) === playingId) {
      return;
    }

    if (playingId) {
      url.searchParams.set(RECORDING_PLAY_PARAM, playingId);
    } else {
      url.searchParams.delete(RECORDING_PLAY_PARAM);
    }

    window.history.replaceState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [playingId]);

  function togglePlayer(recordingId: string) {
    const isOpen = playingId === recordingId;
    setPlayingId(isOpen ? null : recordingId);
    setShouldAutoPlay(!isOpen);
  }

  // `recordings` is server-rendered, so a deleted row would linger until the
  // refresh round trip lands. Hiding it locally drops it on the same tick.
  const visibleRecordings = recordings.filter(
    (recording) => !deletedIds.includes(recording.id),
  );

  function handleDeleted(recording: Recording) {
    setDeletedIds((ids) => [...ids, recording.id]);
    setDeletedName(recording.originalName);
    setPlayingId((id) => (id === recording.id ? null : id));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {/* A row silently disappearing tells a sighted user the delete worked;
          the live region is how everyone else finds out. */}
      {deletedName ? (
        <Alert aria-live="polite" role="status" status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>«{deletedName}» oʻchirildi.</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {visibleRecordings.length === 0 ? (
        <p className="text-sm text-muted">
          Hozircha yuklangan fayllar yoʻq.
          {isOwner ? ' Birinchi yozuvni quyidagi shakl orqali yuklang.' : ''}
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {visibleRecordings.map((recording) => {
            const isPlaying = playingId === recording.id;
            const playerId = `recording-player-${recording.id}`;

            return (
              <li className="py-3 first:pt-0 last:pb-0" key={recording.id}>
                <div className="flex flex-wrap items-start gap-3">
                  <span className="mt-0.5 shrink-0 text-muted">
                    <RecordingIcon mimeType={recording.mimeType} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium text-foreground"
                      title={recording.originalName}
                    >
                      {recording.originalName}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed break-words text-muted">
                      {formatFileSize(recording.size)}
                      {' · '}
                      <time dateTime={recording.createdAt}>
                        {formatMeetingDate(recording.createdAt)}
                      </time>
                      {' · '}
                      Yukladi: {recording.uploaderEmail}
                    </p>
                  </div>
                  {/* Narrow viewports cannot fit the labelled buttons next to the
                  file name, so the actions wrap onto their own row there. */}
                  <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-2 sm:w-auto">
                    {isPlayable(recording.mimeType) ? (
                      <Button
                        aria-controls={isPlaying ? playerId : undefined}
                        aria-expanded={isPlaying}
                        aria-label={`${isPlaying ? 'Yopish' : 'Ijro etish'}: ${recording.originalName}`}
                        className="gap-1.5"
                        onPress={() => togglePlayer(recording.id)}
                        variant="ghost"
                      >
                        {isPlaying ? <CloseIcon /> : <PlayIcon />}
                        {isPlaying ? 'Yopish' : 'Ijro etish'}
                      </Button>
                    ) : null}

                    {/* A plain anchor rather than a fetch + Blob: the API answers
                    with `Content-Disposition: attachment`, so the browser
                    streams straight to disk instead of buffering a file that
                    may be hundreds of megabytes in memory. */}
                    <a
                      aria-label={`Yuklab olish: ${recording.originalName}`}
                      className={buttonVariants({
                        className: 'gap-1.5',
                        variant: 'ghost',
                      })}
                      download={recording.originalName}
                      href={`${recordingContentHref(meetingId, recording.id)}?download=true`}
                    >
                      <DownloadIcon />
                      Yuklab olish
                    </a>

                    {isOwner ? (
                      <RecordingDeleteButton
                        meetingId={meetingId}
                        onDeleted={handleDeleted}
                        recording={recording}
                      />
                    ) : null}
                  </div>
                </div>

                {isPlaying ? (
                  <div className="mt-3 pl-8" id={playerId}>
                    <RecordingPlayer
                      autoPlay={shouldAutoPlay}
                      meetingId={meetingId}
                      recording={recording}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
