import type { Metadata } from 'next';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'Tizimga kirish',
  description: 'Video uchrashuvlar hisobingizga kiring',
};

export default function LoginPage() {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-background-secondary px-4 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12rem] left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl"
      />
      <LoginForm />
    </div>
  );
}
