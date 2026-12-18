import { Suspense } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

async function CitizenDashboardContent() {
  const user = await getCurrentUser();
  if (!user) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">We could not load your profile. Please sign in again.</p>;
  const supabase = await createClient();
  const [{ data: upcoming, error: appointmentError }, { count: waitingCount, error: queueError }] = await Promise.all([
    supabase.from('appointments').select('id, status, time_slots(slot_date, start_time), services(name)').eq('citizen_id', user.id).in('status', ['booked', 'checked_in']).order('created_at', { ascending: true }).limit(5),
    supabase.from('queue_entries').select('id', { count: 'exact', head: true }).eq('citizen_id', user.id).eq('status', 'waiting'),
  ]);
  const error = appointmentError ?? queueError;
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Dashboard could not be loaded: {error.message}</p>;
  const records = (upcoming ?? []) as unknown as Array<{ id: string; status: string; time_slots: unknown; services: unknown }>;
  const related = (value: unknown, key: string): string => {
    const record = Array.isArray(value) ? value[0] : value;
    if (!record || typeof record !== 'object') return '';
    const field = (record as Record<string, unknown>)[key];
    return typeof field === 'string' ? field : '';
  };

  return (
    <>
      <div className="mb-8"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Citizen dashboard</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Hello, {user.fullName || 'there'}</h1><p className="mt-2 text-zinc-600">Manage your service visits and queue updates in one place.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">Upcoming appointments</p><p className="mt-2 text-3xl font-bold">{records.length}</p><Link className="mt-3 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/citizen/appointments">View appointments →</Link></div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">Waiting in queue</p><p className="mt-2 text-3xl font-bold">{waitingCount ?? 0}</p><Link className="mt-3 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/citizen/appointments">Check queue status →</Link></div>
      </div>
      <section className="mt-7 rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between gap-4"><h2 className="font-semibold text-zinc-900">Next visits</h2><Link className="text-sm font-semibold text-teal-800 hover:underline" href="/citizen/appointments">See all</Link></div>
        {!records.length ? <p className="mt-4 rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">You have no upcoming appointments. <Link className="font-semibold text-teal-800 hover:underline" href="/citizen/book">Book a service</Link>.</p> : <ul className="mt-4 divide-y divide-zinc-100">{records.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-medium text-zinc-900">{related(item.services, 'name') || 'Service appointment'}</p><p className="mt-1 text-sm text-zinc-600">{related(item.time_slots, 'slot_date')} · {related(item.time_slots, 'start_time').slice(0, 5)}</p></div><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-900">{item.status.replaceAll('_', ' ')}</span></li>)}</ul>}
      </section>
    </>
  );
}

export default function CitizenDashboardPage() {
  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"><Suspense fallback={<p className="text-sm text-zinc-500">Loading your dashboard…</p>}><CitizenDashboardContent /></Suspense></main>;
}
