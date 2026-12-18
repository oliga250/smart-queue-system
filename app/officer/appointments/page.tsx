import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { getOfficerAssignments, kigaliToday } from '@/lib/officer';

async function TodayAppointments() {
  const { assignments, error } = await getOfficerAssignments();
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Assigned services could not be loaded: {error}</p>;
  if (!assignments.length) return <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">No services are assigned to your account.</p>;
  const supabase = await createClient();
  const { data, error: queryError } = await supabase.from('appointments').select('id, status, created_at, profiles(full_name, phone), services(name), time_slots!inner(slot_date, start_time, end_time)').in('service_id', assignments.map((item) => item.serviceId)).eq('time_slots.slot_date', kigaliToday()).order('created_at');
  if (queryError) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Appointments could not be loaded: {queryError.message}</p>;
  const items = (data ?? []) as unknown as Array<{ id: string; status: string; profiles: unknown; services: unknown; time_slots: unknown }>;
  const relation = (value: unknown) => Array.isArray(value) ? value[0] as Record<string, unknown> | undefined : value as Record<string, unknown> | undefined;
  const stringValue = (value: unknown, key: string) => { const result = relation(value)?.[key]; return typeof result === 'string' ? result : ''; };
  if (!items.length) return <p className="rounded-xl border border-zinc-200 bg-white p-5 text-zinc-600">There are no appointments for your assigned services today.</p>;
  return <div className="space-y-3">{items.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4"><div><h2 className="font-semibold text-zinc-900">{stringValue(item.profiles, 'full_name') || 'Citizen'}</h2><p className="mt-1 text-sm text-zinc-600">{stringValue(item.services, 'name')} · {stringValue(item.time_slots, 'start_time').slice(0, 5)}–{stringValue(item.time_slots, 'end_time').slice(0, 5)}</p><p className="mt-1 text-xs text-zinc-500">{stringValue(item.profiles, 'phone')}</p></div><span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold capitalize text-teal-900">{item.status.replaceAll('_', ' ')}</span></article>)}</div>;
}

export default function OfficerAppointmentsPage() {
  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Service officer</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Today’s appointments</h1><p className="mt-2 mb-7 text-zinc-600">Appointments for services assigned to you · Africa/Kigali.</p><Suspense fallback={<p className="text-sm text-zinc-500">Loading appointments…</p>}><TodayAppointments /></Suspense></main>;
}
