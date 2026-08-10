import { formatFileSize, formatMeetingDate, type Recording } from '@/lib/api';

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

function RecordingIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith('video/')) {
    return <VideoIcon />;
  }

  if (mimeType.startsWith('audio/')) {
    return <AudioIcon />;
  }

  return <FileIcon />;
}

export function RecordingsList({
  recordings,
  isOwner = false,
}: {
  recordings: Recording[];
  isOwner?: boolean;
}) {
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
      {recordings.map((recording) => (
        <li
          className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
          key={recording.id}
        >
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
        </li>
      ))}
    </ul>
  );
}
