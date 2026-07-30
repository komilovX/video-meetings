import type { Metadata } from 'next';
import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Roʻyxatdan oʻtish',
  description: 'Video uchrashuvlar uchun yangi hisob yarating',
};

export default function RegisterPage() {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-background-secondary px-4 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12rem] left-1/2 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl"
      />
      <RegisterForm />
    </div>
  );
}
