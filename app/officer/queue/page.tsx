import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { getOfficerAssignments, kigaliToday } from '@/lib/officer';
import { LiveQueue } from '@/components/officer/live-queue';

async function OfficerQueueContent() {
  const { assignments, error } = await getOfficerAssignments();
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Assigned services could not be loaded: {error}</p>;
  if (!assignments.length) return <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">No services are assigned to your account. Ask an admin for access.</p>;
  const supabase = await createClient();
  const { data, error: queryError } = await supabase.from('queue_entries').select('id, service_id, ticket, queue_number, status, created_at, services(name)').in('service_id', assignments.map((item) => item.serviceId)).eq('queue_date', kigaliToday()).order('queue_number');
  if (queryError) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Queue could not be loaded: {queryError.message}</p>;
  const initialEntries = ((data ?? []) as unknown as Array<{ id: string; service_id: string; ticket: string; queue_number: number; status: string; created_at: string; services: unknown }>).map((entry) => {
    const service = Array.isArray(entry.services) ? entry.services[0] : entry.services;
    const name = service && typeof service === 'object' && typeof (service as { name?: unknown }).name === 'string' ? (service as { name: string }).name : 'Service';
    return { ...entry, service_name: name };
  });
  return <LiveQueue assignments={assignments} initialEntries={initialEntries} />;
}

export default function OfficerQueuePage() {
  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Service officer</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Queue</h1><p className="mt-2 mb-7 text-zinc-600">Call the next visitor and update service progress.</p><Suspense fallback={<p className="text-sm text-zinc-500">Loading assigned queue…</p>}><OfficerQueueContent /></Suspense></main>;
}
