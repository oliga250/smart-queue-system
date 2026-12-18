'use client';

import { useActionState } from 'react';
import { updateProfileAction } from '@/app/actions/citizen';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form-controls';

export function ProfileForm({ fullName, phone }: { fullName: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, {});
  return (
    <form action={action} className="max-w-xl space-y-4">
      <div><Label htmlFor="fullName">Full name</Label><Input autoComplete="name" defaultValue={fullName} id="fullName" name="fullName" required /></div>
      <div><Label htmlFor="phone">Phone number</Label><Input autoComplete="tel" defaultValue={phone} id="phone" name="phone" required type="tel" /></div>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.success && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">{state.success}</p>}
      <Button disabled={pending} type="submit">{pending ? 'Saving…' : 'Save profile'}</Button>
    </form>
  );
}
