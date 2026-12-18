import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { AdminPage } from '@/app/admin/_components/display';
import { CancelAppointment, CheckInAppointment, RescheduleAppointment } from '@/components/citizen/appointment-actions';

const kigaliToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const relation = (value: unknown) => Array.isArray(value) ? value[0] as Record<string, unknown> | undefined : value as Record<string, unknown> | undefined;
const field = (value: unknown, key: string) => { const result = relation(value)?.[key]; return typeof result === 'string' ? result : ''; };
const formatDate = (date: string) => new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeZone: 'Africa/Kigali' }).format(new Date(`${date}T12:00:00+03:00`));

async function AppointmentList() {
  const user = await getCurrentUser();
  if (!user) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Please sign in again to see your appointments.</p>;
  const supabase = await createClient();
  const { data, error } = await supabase.from('appointments').select('id, status, service_id, created_at, services(name), time_slots(slot_date, start_time, end_time), queue_entries(id, ticket)').eq('citizen_id', user.id).order('created_at', { ascending: false });
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Appointments could not be loaded: {error.message}</p>;
  const appointments = (data ?? []) as unknown as Array<{ id: string; status: string; service_id: string; services: unknown; time_slots: unknown; queue_entries: unknown }>;
  if (!appointments.length) return <p className="rounded-xl border border-zinc-200 bg-white p-5 text-zinc-600">You do not have any appointments yet.</p>;

  return <div className="space-y-4">{appointments.map((appointment) => {
    const slot = relation(appointment.time_slots);
    const slotDate = typeof slot?.slot_date === 'string' ? slot.slot_date : '';
    const slotStart = typeof slot?.start_time === 'string' ? slot.start_time.slice(0, 5) : '';
    const queue = relation(appointment.queue_entries);
    const ticket = typeof queue?.ticket === 'string' ? queue.ticket : '';
    return <article key={appointment.id} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h2 className="font-semibold text-zinc-950">{field(appointment.services, 'name') || 'Service appointment'}</h2><p className="mt-1 text-sm text-zinc-600">{slotDate ? formatDate(slotDate) : 'Date not available'} {slotStart ? `at ${slotStart}` : ''} · Africa/Kigali</p><p className="mt-2 text-sm text-zinc-500">Status: <span className="font-medium capitalize text-zinc-800">{appointment.status.replaceAll('_', ' ')}</span></p>{ticket && <p className="mt-2 text-sm font-semibold text-teal-800">Queue ticket: {ticket}</p>}</div>
        <div className="flex flex-wrap gap-3">{appointment.status === 'booked' && slotDate === kigaliToday() && <CheckInAppointment appointmentId={appointment.id} />}{appointment.status === 'booked' && <RescheduleAppointment appointmentId={appointment.id} serviceId={appointment.service_id} />}{appointment.status === 'booked' && <CancelAppointment appointmentId={appointment.id} />}{ticket && <a className="text-sm font-semibold text-teal-800 hover:underline" href={`/citizen/queue/${relation(queue)?.id}`}>View queue status</a>}</div>
      </div>
    </article>;
  })}</div>;
}

export default function CitizenAppointmentsPage() {
  return <AdminPage title="My appointments" description="Review, reschedule or cancel your bookings. Check in on the day of your visit."><Suspense fallback={<p className="text-sm text-zinc-500">Loading your appointments…</p>}><AppointmentList /></Suspense></AdminPage>;
}
