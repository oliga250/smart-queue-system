'use client';

import { useActionState, useEffect, useState } from 'react';
import { cancelAppointmentAction, checkInAction, rescheduleAppointmentAction, type CitizenActionState } from '@/app/actions/citizen';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { createClient } from '@/lib/supabase/client';

type Slot = { id: string; slot_date: string; start_time: string; end_time: string; capacity: number; booked_count: number };
const initialState: CitizenActionState = {};

function Feedback({ state }: { state: CitizenActionState }) {
  if (state.error) return <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-800">{state.error}</p>;
  if (state.success) return <p role="status" className="rounded-lg bg-teal-50 p-2 text-xs text-teal-900">{state.success}</p>;
  return null;
}

export function CancelAppointment({ appointmentId }: { appointmentId: string }) {
  const [state, action, pending] = useActionState(cancelAppointmentAction, initialState);
  return <form action={action} className="space-y-2"><input type="hidden" name="appointmentId" value={appointmentId} /><Button disabled={pending} type="submit" variant="danger">{pending ? 'Cancelling…' : 'Cancel'}</Button><Feedback state={state} /></form>;
}

export function CheckInAppointment({ appointmentId }: { appointmentId: string }) {
  const [state, action, pending] = useActionState(checkInAction, initialState);
  return <form action={action} className="space-y-2"><input type="hidden" name="appointmentId" value={appointmentId} /><Button disabled={pending} type="submit">{pending ? 'Checking in…' : 'Check in'}</Button><Feedback state={state} /></form>;
}

export function RescheduleAppointment({ appointmentId, serviceId }: { appointmentId: string; serviceId: string }) {
  const [date, setDate] = useState('');
  const [result, setResult] = useState<{ key: string; slots?: Slot[]; error?: string } | null>(null);
  const [slotId, setSlotId] = useState('');
  const [state, action, pending] = useActionState(rescheduleAppointmentAction, initialState);
  const minDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const resultKey = `${serviceId}:${date}`;
  const slots = result?.key === resultKey ? result.slots ?? [] : [];
  const error = result?.key === resultKey ? result.error ?? null : null;
  const loading = Boolean(date && result?.key !== resultKey);

  useEffect(() => {
    let active = true;
    if (!date) return;
    const load = async () => {
      try {
        const supabase = createClient();
        const { data, error: queryError } = await supabase.from('time_slots').select('id, slot_date, start_time, end_time, capacity, booked_count').eq('service_id', serviceId).eq('slot_date', date).eq('is_active', true).order('start_time');
        if (queryError) throw new Error(queryError.message);
        if (active) setResult({ key: resultKey, slots: (data ?? []) as Slot[] });
      } catch (caught) {
        if (active) setResult({ key: resultKey, error: caught instanceof Error ? caught.message : 'Could not load times.' });
      }
    };
    void load();
    return () => { active = false; };
  }, [date, resultKey, serviceId]);

  return (
    <details className="min-w-52">
      <summary className="cursor-pointer text-sm font-semibold text-teal-800">Reschedule</summary>
      <form action={action} className="mt-3 space-y-3">
        <input type="hidden" name="appointmentId" value={appointmentId} />
        <div><Label htmlFor={`date-${appointmentId}`}>New date</Label><Input id={`date-${appointmentId}`} min={minDate} onChange={(event) => { setDate(event.target.value); setSlotId(''); }} type="date" value={date} required /></div>
        {loading && <p className="text-xs text-zinc-500">Loading available times…</p>}
        {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
        {date && !loading && !error && <div><Label htmlFor={`slot-${appointmentId}`}>New time</Label><Select id={`slot-${appointmentId}`} name="slotId" onChange={(event) => setSlotId(event.target.value)} required value={slotId}><option value="" disabled>Select a time</option>{slots.filter((slot) => slot.booked_count < slot.capacity).map((slot) => <option key={slot.id} value={slot.id}>{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} ({slot.capacity - slot.booked_count} left)</option>)}</Select>{slots.filter((slot) => slot.booked_count < slot.capacity).length === 0 && <p className="mt-1 text-xs text-zinc-500">No times available for this date.</p>}</div>}
        <Button disabled={pending || !slotId} type="submit" variant="secondary">{pending ? 'Saving…' : 'Confirm new time'}</Button>
        <Feedback state={state} />
      </form>
    </details>
  );
}
