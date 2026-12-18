import 'server-only';
import { createClient } from '@/lib/supabase/server';

export type ReportFilters = { from: string; to: string; serviceId?: string };

export async function getReportData(filters: ReportFilters) {
  const supabase = await createClient();
  let queueQuery = supabase.from('queue_entries').select('id, ticket, queue_date, service_id, status, created_at, called_at, started_at, completed_at, services(name)').gte('queue_date', filters.from).lte('queue_date', filters.to).order('queue_date').order('queue_number');
  let cancelledQuery = supabase.from('appointments').select('id, service_id, time_slots!inner(slot_date)').eq('status', 'cancelled').gte('time_slots.slot_date', filters.from).lte('time_slots.slot_date', filters.to);
  if (filters.serviceId) {
    queueQuery = queueQuery.eq('service_id', filters.serviceId);
    cancelledQuery = cancelledQuery.eq('service_id', filters.serviceId);
  }
  const [{ data: queue, error: queueError }, { data: cancelled, error: cancelledError }, { data: services, error: servicesError }] = await Promise.all([
    queueQuery,
    cancelledQuery,
    supabase.from('services').select('id, name').order('name'),
  ]);
  const error = queueError ?? cancelledError ?? servicesError;
  if (error) return { rows: [], services: [], cancelledAppointments: 0, error: error.message };
  return { rows: queue ?? [], services: services ?? [], cancelledAppointments: cancelled?.length ?? 0, error: null };
}

export function calculateMetrics(rows: Array<{ status: string; created_at: string; called_at: string | null; started_at: string | null; completed_at: string | null }>, cancelledAppointments: number) {
  const average = (durations: number[]) => durations.length ? Math.round(durations.reduce((sum, duration) => sum + duration, 0) / durations.length / 60_000) : null;
  const waitMinutes = rows.filter((row) => row.called_at).map((row) => new Date(row.called_at!).getTime() - new Date(row.created_at).getTime()).filter((value) => value >= 0);
  const serviceMinutes = rows.filter((row) => row.started_at && row.completed_at).map((row) => new Date(row.completed_at!).getTime() - new Date(row.started_at!).getTime()).filter((value) => value >= 0);
  return {
    total: rows.length,
    completed: rows.filter((row) => row.status === 'completed').length,
    cancelled: cancelledAppointments + rows.filter((row) => row.status === 'cancelled').length,
    noShows: rows.filter((row) => row.status === 'no_show').length,
    averageWait: average(waitMinutes),
    averageService: average(serviceMinutes),
  };
}
