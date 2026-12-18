'use client';

import { useActionState } from 'react';
import { markNotificationReadAction } from '@/app/actions/notifications';
import { Button } from '@/components/ui/button';

export function MarkNotificationRead({ notificationId }: { notificationId: string }) {
  const [state, action, pending] = useActionState(markNotificationReadAction, {});
  return <form action={action} className="space-y-2"><input type="hidden" name="notificationId" value={notificationId} /><Button disabled={pending} type="submit" variant="secondary">{pending ? 'Saving…' : 'Mark read'}</Button>{state.error && <p role="alert" className="text-xs text-red-700">{state.error}</p>}{state.success && <p role="status" className="text-xs text-teal-800">{state.success}</p>}</form>;
}
