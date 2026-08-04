'use client';

import { useEffect, useRef, useState } from 'react';
import { Alert, Button, ProgressBar } from '@heroui/react';

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

interface UploadErrorBody {
  message?: string | string[];
}

function parseErrorMessage(responseText: string): string {
  try {
    const body = JSON.parse(responseText) as UploadErrorBody;
    const message = Array.isArray(body.message)
      ? body.message.join(' ')
      : body.message;
    return message ?? 'Faylni yuklashda xatolik yuz berdi.';
  } catch {
    return 'Faylni yuklashda xatolik yuz berdi.';
  }
}

export function RecordingUpload({ meetingId }: { meetingId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    setStatus('uploading');
    setProgress(0);
    setFileName(file.name);
    setErrorMessage(null);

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
      } else {
        setStatus('error');
        setErrorMessage(parseErrorMessage(xhr.responseText));
      }
    };

    xhr.onerror = () => {
      setStatus('error');
      setErrorMessage(
        'Tarmoq xatosi yuz berdi. Internet aloqangizni tekshirib, qaytadan urinib koʻring.',
      );
    };

    xhr.onabort = () => {
      setStatus('idle');
      setProgress(0);
      setFileName(null);
      setErrorMessage(null);
    };

    xhr.send(formData);
  }

  function cancelUpload() {
    xhrRef.current?.abort();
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
        </Alert>
      ) : null}
    </div>
  );
}
