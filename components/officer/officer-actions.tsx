'use client';

import { useActionState } from 'react';
import { callNextAction, registerWalkInAction, setCounterOpenAction, updateQueueStatusAction, type OfficerActionState } from '@/app/actions/officer';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/form-controls';

const initialState: OfficerActionState = {};
function Feedback({ state }: { state: OfficerActionState }) {
  if (state.error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>;
  if (state.success) return <p role="status" className="rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-900">{state.success}</p>;
  return null;
}

export function CallNextForm({ serviceId, counterId, counterOpen = true }: { serviceId: string; counterId: string | null; counterOpen?: boolean }) {
  const [state, action, pending] = useActionState(callNextAction, initialState);
  return <form action={action} className="space-y-2"><input type="hidden" name="serviceId" value={serviceId} />{counterId && <input type="hidden" name="counterId" value={counterId} />}<Button disabled={pending || (counterId !== null && !counterOpen)} type="submit">{pending ? 'Calling…' : counterId && !counterOpen ? 'Open counter to call next' : 'Call next'}</Button><Feedback state={state} /></form>;
}

export function CounterOpenControl({ counterId, isOpen }: { counterId: string; isOpen: boolean }) {
  const [state, action, pending] = useActionState(setCounterOpenAction, initialState);
  return <form action={action} className="space-y-2">
    <input type="hidden" name="counterId" value={counterId} />
    <input type="hidden" name="isOpen" value={String(!isOpen)} />
    <Button disabled={pending} type="submit" variant="secondary">{pending ? 'Updating…' : isOpen ? 'Pause counter' : 'Open counter'}</Button>
    <Feedback state={state} />
  </form>;
}

export function QueueStatusForm({ entryId, status }: { entryId: string; status: 'serving' | 'completed' | 'skipped' | 'no_show' }) {
  const [state, action, pending] = useActionState(updateQueueStatusAction, initialState);
  const label = { serving: 'Mark serving', completed: 'Complete service', skipped: 'Skip', no_show: 'No-show' }[status];
  return <form action={action} className="space-y-2"><input type="hidden" name="entryId" value={entryId} /><input type="hidden" name="status" value={status} /><Button disabled={pending} type="submit" variant={status === 'skipped' || status === 'no_show' ? 'secondary' : 'primary'}>{pending ? 'Updating…' : label}</Button><Feedback state={state} /></form>;
}

export function WalkInForm({ services }: { services: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(registerWalkInAction, initialState);
  return <form action={action} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
    <div><Label htmlFor="serviceId">Service</Label><Select id="serviceId" name="serviceId" required defaultValue=""><option value="" disabled>Select assigned service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
    <div><Label htmlFor="name">Visitor name</Label><Input autoComplete="name" id="name" name="name" required /></div>
    <div><Label htmlFor="phone">Phone number (optional)</Label><Input autoComplete="tel" id="phone" name="phone" type="tel" /></div>
    <Feedback state={state} />
    <Button disabled={pending || !services.length} type="submit">{pending ? 'Registering…' : 'Add to queue'}</Button>
  </form>;
}
