import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type OfficerAssignment = { serviceId: string; serviceName: string; counterId: string | null; counterName: string | null; counterOpen: boolean };
function relation(value: unknown): Record<string, unknown> | null {
  const item = Array.isArray(value) ? value[0] : value;
  return item && typeof item === 'object' ? item as Record<string, unknown> : null;
}
function relationString(value: unknown, key: string): string | null {
  const name = relation(value)?.[key];
  return typeof name === 'string' ? name : null;
}

export async function getOfficerAssignments() {
  const supabase = await createClient();
  const { data, error } = await supabase.from('officer_assignments').select('service_id, counter_id, services(name), counters(name, is_open)').order('created_at');
  const assignments = ((data ?? []) as unknown as Array<{ service_id: string; counter_id: string | null; services: unknown; counters: unknown }>).map((item) => ({
    serviceId: item.service_id,
    serviceName: relationString(item.services, 'name') ?? 'Service',
    counterId: item.counter_id,
    counterName: relationString(item.counters, 'name'),
    counterOpen: relation(item.counters)?.is_open === true,
  }));
  return { assignments, error: error?.message ?? null };
}

export function kigaliToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
