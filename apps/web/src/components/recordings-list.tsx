'use client';

import { useState } from 'react';
import { Alert, Button, buttonVariants } from '@heroui/react';
import { formatFileSize, formatMeetingDate, type Recording } from '@/lib/api';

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
  meetingId,
  recording,
}: {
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
        autoPlay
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
      autoPlay
      className="w-full"
      controls
      onError={() => setHasError(true)}
      preload="metadata"
      src={source}
    />
  );
}

export function RecordingsList({
  meetingId,
  recordings,
  isOwner = false,
}: {
  meetingId: string;
  recordings: Recording[];
  isOwner?: boolean;
}) {
  // Only one recording plays at a time — opening another closes the previous
  // player, so two files never overlap on the same page.
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (recordings.length === 0) {
    return (
      <p className="text-sm text-muted">
        Hozircha yuklangan fayllar yoʻq.
        {isOwner ? ' Birinchi yozuvni quyidagi shakl orqali yuklang.' : ''}
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {recordings.map((recording) => {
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
              {/* Narrow viewports cannot fit two labelled buttons next to the
                  file name, so the actions wrap onto their own row there. */}
              <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
                {isPlayable(recording.mimeType) ? (
                  <Button
                    aria-controls={isPlaying ? playerId : undefined}
                    aria-expanded={isPlaying}
                    aria-label={`${isPlaying ? 'Yopish' : 'Ijro etish'}: ${recording.originalName}`}
                    className="gap-1.5"
                    onPress={() =>
                      setPlayingId(isPlaying ? null : recording.id)
                    }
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
              </div>
            </div>

            {isPlaying ? (
              <div className="mt-3 pl-8" id={playerId}>
                <RecordingPlayer meetingId={meetingId} recording={recording} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
