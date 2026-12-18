import { Suspense, type ReactNode } from 'react';
import { AdminNav } from '@/components/admin/admin-nav';
import { requireRole } from '@/lib/auth';

async function AdminContent({ children }: { children: ReactNode }) {
  await requireRole('admin');
  return children;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AdminNav />
      <Suspense fallback={<div className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 text-sm text-zinc-500">Loading your account…</div>}>
        <AdminContent>{children}</AdminContent>
      </Suspense>
    </>
  );
}
