import { Suspense } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getOfficerAssignments, kigaliToday } from '@/lib/officer';

async function OfficerDashboardContent() {
  const { assignments, error: assignmentError } = await getOfficerAssignments();
  if (assignmentError) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Your assigned services could not be loaded: {assignmentError}</p>;
  if (!assignments.length) return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10"><h1 className="text-3xl font-bold">Officer dashboard</h1><p className="mt-4 rounded-lg bg-amber-50 p-4 text-amber-900">No services are assigned to your account yet. Ask an administrator to assign your services.</p></main>;
  const supabase = await createClient();
  const serviceIds = assignments.map((item) => item.serviceId);
  const [{ count: waitingCount, error: queueError }, { count: appointmentCount, error: appointmentError }] = await Promise.all([
    supabase.from('queue_entries').select('id', { count: 'exact', head: true }).in('service_id', serviceIds).eq('queue_date', kigaliToday()).eq('status', 'waiting'),
    supabase.from('appointments').select('id, time_slots!inner(slot_date)', { count: 'exact', head: true }).in('service_id', serviceIds).eq('time_slots.slot_date', kigaliToday()),
  ]);
  const problem = queueError ?? appointmentError;
  if (problem) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Dashboard data could not be loaded: {problem.message}</p>;

  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
    <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Service officer</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Today’s service desk</h1><p className="mt-2 text-zinc-600">Assigned services and visitor activity for {kigaliToday()} (Africa/Kigali).</p>
    <div className="mt-7 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">Waiting visitors</p><p className="mt-2 text-3xl font-bold">{waitingCount ?? 0}</p><Link className="mt-3 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/officer/queue">Open queue →</Link></div><div className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">Today’s appointments</p><p className="mt-2 text-3xl font-bold">{appointmentCount ?? 0}</p><Link className="mt-3 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/officer/appointments">View appointments →</Link></div></div>
    <section className="mt-7"><h2 className="text-lg font-semibold">Your assigned services</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{assignments.map((item) => <article key={item.serviceId} className="rounded-2xl border border-zinc-200 bg-white p-5"><h3 className="font-semibold text-zinc-900">{item.serviceName}</h3><p className="mt-1 text-sm text-zinc-600">{item.counterName ? `Counter: ${item.counterName}` : 'No counter assigned'}</p><Link className="mt-4 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/officer/queue">Manage queue →</Link></article>)}</div></section>
  </main>;
}

export default function OfficerDashboardPage() {
  return <Suspense fallback={<main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 text-sm text-zinc-500">Loading officer dashboard…</main>}><OfficerDashboardContent /></Suspense>;
}
