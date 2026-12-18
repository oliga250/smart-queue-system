import { Suspense, type ReactNode } from 'react';
import { CitizenNav } from '@/components/citizen/citizen-nav';
import { requireRole } from '@/lib/auth';

async function CitizenContent({ children }: { children: ReactNode }) {
  await requireRole('citizen');
  return children;
}

export default function CitizenLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CitizenNav />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 text-sm text-zinc-500">Loading your account…</div>}>
        <CitizenContent>{children}</CitizenContent>
      </Suspense>
    </>
  );
}
