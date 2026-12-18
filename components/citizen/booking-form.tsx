'use client';

import { useActionState, useEffect, useState } from 'react';
import { bookAppointmentAction, type CitizenActionState } from '@/app/actions/citizen';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { createClient } from '@/lib/supabase/client';
import type { PublicService } from '@/lib/services';

type Slot = { id: string; slot_date: string; start_time: string; end_time: string; capacity: number; booked_count: number };
const initialState: CitizenActionState = {};

function kigaliDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

export function BookingForm({ services }: { services: PublicService[] }) {
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(kigaliDate);
  const [result, setResult] = useState<{ key: string; slots?: Slot[]; error?: string } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [state, action, pending] = useActionState(bookAppointmentAction, initialState);
  const minDate = kigaliDate();
  const resultKey = `${serviceId}:${date}`;
  const slots = result?.key === resultKey ? result.slots ?? [] : [];
  const loadError = result?.key === resultKey ? result.error ?? null : null;
  const loading = Boolean(serviceId && date && result?.key !== resultKey);

  useEffect(() => {
    let active = true;
    if (!serviceId || !date) return;

    const loadSlots = async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.from('time_slots').select('id, slot_date, start_time, end_time, capacity, booked_count').eq('service_id', serviceId).eq('slot_date', date).eq('is_active', true).order('start_time');
        if (error) throw new Error(error.message);
        if (active) setResult({ key: resultKey, slots: (data ?? []) as Slot[] });
      } catch (caught) {
        if (active) setResult({ key: resultKey, error: caught instanceof Error ? caught.message : 'Could not load appointment times.' });
      }
    };

    void loadSlots();
    return () => { active = false; };
  }, [serviceId, date, resultKey]);

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
      <div><Label htmlFor="serviceId">Service</Label><Select id="serviceId" onChange={(event) => { setServiceId(event.target.value); setSelectedSlot(''); }} required value={serviceId}><option value="" disabled>Select a service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
      <div><Label htmlFor="date">Appointment date</Label><Input id="date" min={minDate} onChange={(event) => { setDate(event.target.value); setSelectedSlot(''); }} required type="date" value={date} /></div>
      {serviceId && <div>
        <Label htmlFor="slotId">Available time</Label>
        {loading ? <p className="mt-2 text-sm text-zinc-500">Checking availability…</p> : null}
        {loadError ? <p role="alert" className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">Could not load slots: {loadError}</p> : null}
        {!loading && !loadError && slots.length === 0 ? <p className="mt-2 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-600">No appointment slots are available on this date. Try another date.</p> : null}
        {slots.length > 0 && <Select id="slotId" name="slotId" onChange={(event) => setSelectedSlot(event.target.value)} required value={selectedSlot}><option value="" disabled>Choose an available time</option>{slots.filter((slot) => slot.booked_count < slot.capacity).map((slot) => <option key={slot.id} value={slot.id}>{slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} · {slot.capacity - slot.booked_count} places left</option>)}</Select>}
      </div>}
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.success && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">{state.success}</p>}
      <Button disabled={pending || !selectedSlot} type="submit">{pending ? 'Booking…' : 'Book appointment'}</Button>
    </form>
  );
}
