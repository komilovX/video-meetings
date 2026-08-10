import { Button } from '@heroui/react';
import { logoutAction } from '@/app/actions';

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

export function AppHeader({ userEmail }: { userEmail: string }) {
  return (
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
          {userEmail}
        </span>
        <form action={logoutAction}>
          <Button type="submit" variant="outline">
            Chiqish
          </Button>
        </form>
      </div>
    </header>
  );
}
