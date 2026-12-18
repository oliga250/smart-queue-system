'use client';

import type { ReactNode } from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import type { AdminActionState } from '@/app/actions/admin';

type AdminAction = (state: AdminActionState, formData: FormData) => Promise<AdminActionState>;

export function ActionForm({ action, children, submitLabel, variant = 'primary', className = '' }: { action: AdminAction; children: ReactNode; submitLabel: string; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; className?: string }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={`space-y-3 ${className}`}>
      {children}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
      {state.success && <p role="status" className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-900">{state.success}</p>}
      <Button disabled={pending} type="submit" variant={variant}>{pending ? 'Saving…' : submitLabel}</Button>
    </form>
  );
}
