'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, ProgressBar } from '@heroui/react';

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

interface UploadErrorBody {
  message?: string | string[];
}

// Mirrors apps/api/src/recordings/recordings.constants.ts so invalid files are
// rejected instantly, without waiting on a round trip to the server.
const ALLOWED_MIME_TYPE_PATTERN = /^(video|audio)\//;
const MAX_FILE_SIZE_BYTES = 500 * 1024 * 1024;

const KNOWN_ERROR_TRANSLATIONS: Record<string, string> = {
  'Only video or audio files are allowed':
    'Faqat video yoki audio fayllarni yuklash mumkin.',
  'File exceeds the maximum allowed size':
    'Fayl hajmi ruxsat etilgan maksimal hajmdan katta.',
  'File too large': 'Fayl hajmi ruxsat etilgan maksimal hajmdan katta.',
};

function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPE_PATTERN.test(file.type)) {
    return 'Faqat video yoki audio fayllarni yuklash mumkin.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Fayl hajmi ruxsat etilgan maksimal hajmdan katta.';
  }
  return null;
}

function parseErrorMessage(responseText: string): string {
  try {
    const body = JSON.parse(responseText) as UploadErrorBody;
    const message = Array.isArray(body.message)
      ? body.message.join(' ')
      : body.message;
    if (!message) {
      return 'Faylni yuklashda xatolik yuz berdi.';
    }
    return KNOWN_ERROR_TRANSLATIONS[message] ?? message;
  } catch {
    return 'Faylni yuklashda xatolik yuz berdi.';
  }
}

export function RecordingUpload({ meetingId }: { meetingId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const lastFileRef = useRef<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);

  useEffect(() => {
    return () => {
      const xhr = xhrRef.current;
      if (xhr) {
        xhr.onabort = null;
        xhr.abort();
      }
    };
  }, []);

  function upload(file: File) {
    if (status === 'uploading') {
      return;
    }

    lastFileRef.current = file;

    const validationError = validateFile(file);
    if (validationError) {
      setStatus('error');
      setFileName(file.name);
      setErrorMessage(validationError);
      setCanRetry(false);
      return;
    }

    setStatus('uploading');
    setProgress(0);
    setFileName(file.name);
    setErrorMessage(null);
    setCanRetry(false);

    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open('POST', `/meetings/${meetingId}/recordings`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        setStatus('success');
        setProgress(100);
        // The recordings list is server-rendered, so re-fetch the page data to
        // show the file that was just uploaded.
        router.refresh();
      } else {
        setStatus('error');
        setErrorMessage(parseErrorMessage(xhr.responseText));
        // 4xx responses (bad format/size, forbidden, not found, ...) are
        // deterministic — retrying the same file will fail again the same
        // way. Only server-side (5xx) failures are worth retrying.
        setCanRetry(xhr.status >= 500);
      }
    };

    xhr.onerror = () => {
      setStatus('error');
      setErrorMessage(
        'Tarmoq xatosi yuz berdi. Internet aloqangizni tekshirib, qaytadan urinib koʻring.',
      );
      setCanRetry(true);
    };

    xhr.onabort = () => {
      setStatus('idle');
      setProgress(0);
      setFileName(null);
      setErrorMessage(null);
      setCanRetry(false);
    };

    xhr.send(formData);
  }

  function cancelUpload() {
    xhrRef.current?.abort();
  }

  function retryUpload() {
    if (lastFileRef.current) {
      upload(lastFileRef.current);
    }
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      upload(file);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        accept="video/*,audio/*"
        className="hidden"
        disabled={status === 'uploading'}
        onChange={handleFileChange}
        type="file"
      />

      <div className="flex items-center gap-3">
        <Button
          isDisabled={status === 'uploading'}
          onPress={() => inputRef.current?.click()}
          variant="outline"
        >
          {status === 'uploading' ? 'Yuklanmoqda...' : 'Fayl tanlash'}
        </Button>
        {fileName && status !== 'idle' ? (
          <span className="truncate text-sm text-muted">{fileName}</span>
        ) : null}
      </div>

      {status === 'uploading' ? (
        <div className="flex items-center gap-3">
          <ProgressBar
            aria-label="Yuklash jarayoni"
            className="flex-1"
            value={progress}
          >
            <ProgressBar.Track>
              <ProgressBar.Fill />
            </ProgressBar.Track>
            <ProgressBar.Output />
          </ProgressBar>
          <Button onPress={cancelUpload} size="sm" variant="ghost">
            Bekor qilish
          </Button>
        </div>
      ) : null}

      {status === 'success' ? (
        <Alert status="success">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>
              Yozuv muvaffaqiyatli yuklandi.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {status === 'error' ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{errorMessage}</Alert.Description>
          </Alert.Content>
          {canRetry ? (
            <Button onPress={retryUpload} size="sm" variant="outline">
              Qayta urinish
            </Button>
          ) : null}
        </Alert>
      ) : null}
    </div>
  );
}
