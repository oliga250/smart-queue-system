import { Suspense, type ReactNode } from 'react';
import { OfficerNav } from '@/components/officer/officer-nav';
import { requireRole } from '@/lib/auth';

async function OfficerContent({ children }: { children: ReactNode }) {
  await requireRole('officer');
  return children;
}

export default function OfficerLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <OfficerNav />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 text-sm text-zinc-500">Loading your account…</div>}>
        <OfficerContent>{children}</OfficerContent>
      </Suspense>
    </>
  );
}
