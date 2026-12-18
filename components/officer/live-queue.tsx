'use client';

import { useCallback, useEffect, useState } from 'react';
import { CallNextForm, CounterOpenControl, QueueStatusForm } from '@/components/officer/officer-actions';
import { createClient } from '@/lib/supabase/client';

type ServiceAssignment = { serviceId: string; serviceName: string; counterId: string | null; counterName: string | null; counterOpen: boolean };
type QueueItem = { id: string; service_id: string; ticket: string; queue_number: number; status: string; created_at: string; service_name: string };

export function LiveQueue({ assignments, initialEntries }: { assignments: ServiceAssignment[]; initialEntries: QueueItem[] }) {
  const [entries, setEntries] = useState(initialEntries);
  const [error, setError] = useState<string | null>(null);
  const serviceKey = assignments.map((item) => item.serviceId).join(',');

  const refresh = useCallback(async () => {
    const serviceIds = serviceKey ? serviceKey.split(',') : [];
    if (!serviceIds.length) return;
    try {
      const supabase = createClient();
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      const { data, error: queryError } = await supabase.from('queue_entries').select('id, service_id, ticket, queue_number, status, created_at, services(name)').in('service_id', serviceIds).eq('queue_date', today).order('queue_number');
      if (queryError) throw new Error(queryError.message);
      const records = (data ?? []) as unknown as Array<Omit<QueueItem, 'service_name'> & { services: unknown }>;
      setEntries(records.map((record) => {
        const service = Array.isArray(record.services) ? record.services[0] : record.services;
        const serviceName = service && typeof service === 'object' && typeof (service as { name?: unknown }).name === 'string' ? (service as { name: string }).name : 'Service';
        return { ...record, service_name: serviceName };
      }));
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not refresh the waiting list.');
    }
  }, [serviceKey]);

  useEffect(() => {
    if (!serviceKey) return;
    const supabase = createClient();
    const channel = supabase.channel('officer-queue-live').on('postgres_changes', {
      event: '*', schema: 'public', table: 'queue_entries',
    }, () => { void refresh(); }).subscribe();
    const timer = window.setInterval(() => void refresh(), 15_000);
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [refresh, serviceKey]);

  if (!assignments.length) return <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-900">You do not have an assigned service yet. Ask an admin to assign one.</p>;

  return <div className="space-y-6">
    <div className="grid gap-4 md:grid-cols-2">{assignments.map((assignment) => <section key={assignment.serviceId} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5"><div><h2 className="font-semibold text-zinc-900">{assignment.serviceName}</h2><p className="mt-1 text-sm text-zinc-600">{assignment.counterName ? `Assigned counter: ${assignment.counterName} · ${assignment.counterOpen ? 'Open' : 'Paused'}` : 'No counter assigned'}</p></div><div className="flex flex-wrap items-center gap-2">{assignment.counterId && <CounterOpenControl counterId={assignment.counterId} isOpen={assignment.counterOpen} />}<CallNextForm serviceId={assignment.serviceId} counterId={assignment.counterId} counterOpen={assignment.counterOpen} /></div></section>)}</div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Live queue refresh failed: {error}</p>}
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-semibold text-zinc-950">Today’s waiting list</h2><p className="mt-1 text-sm text-zinc-600">Live updates are enabled for assigned services.</p></div><button className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50" onClick={() => void refresh()} type="button">Refresh</button></div>
      {!entries.length ? <p className="mt-5 rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">There are no queue entries for your services today.</p> : <div className="mt-5 space-y-3">{entries.map((entry) => <article key={entry.id} className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-100 p-4 md:flex-row md:items-center"><div><p className="text-lg font-bold text-zinc-900">{entry.ticket}</p><p className="mt-1 text-sm text-zinc-600">{entry.service_name} · <span className="capitalize">{entry.status.replaceAll('_', ' ')}</span></p></div><div className="flex flex-wrap gap-2">{entry.status === 'called' && <><QueueStatusForm entryId={entry.id} status="serving" /><QueueStatusForm entryId={entry.id} status="skipped" /><QueueStatusForm entryId={entry.id} status="no_show" /></>}{entry.status === 'serving' && <QueueStatusForm entryId={entry.id} status="completed" />}</div></article>)}</div>}
    </section>
  </div>;
}
