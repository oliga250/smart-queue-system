'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type QueueStatus = { waiting_count: number; now_serving: string | null };

export function QueueMonitor({ serviceId }: { serviceId: string }) {
  const [status, setStatus] = useState<QueueStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let client: ReturnType<typeof createClient>;

    const refresh = async () => {
      try {
        client ??= createClient();
        const { data, error: rpcError } = await client.rpc('service_queue_status', { p_service_id: serviceId });
        if (rpcError) throw new Error(rpcError.message);
        const row = Array.isArray(data) ? data[0] : data;
        if (!row) throw new Error('Queue status is not available yet.');
        if (active) {
          setStatus(row as QueueStatus);
          setError(null);
          setUpdatedAt(new Intl.DateTimeFormat('en-RW', { timeZone: 'Africa/Kigali', hour: '2-digit', minute: '2-digit' }).format(new Date()));
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Could not load live queue status.');
      }
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 12_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [serviceId]);

  return (
    <section aria-live="polite" className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-2xl bg-teal-800 p-6 text-white">
        <p className="text-sm font-medium text-teal-100">Now serving</p>
        <p className="mt-3 text-4xl font-bold tracking-tight">{status?.now_serving ?? '—'}</p>
        <p className="mt-2 text-sm text-teal-100">Current ticket at the service center</p>
      </div>
      <div className="rounded-2xl border border-zinc-200 bg-white p-6">
        <p className="text-sm font-medium text-zinc-600">People waiting</p>
        <p className="mt-3 text-4xl font-bold tracking-tight text-zinc-900">{status ? status.waiting_count : '—'}</p>
        <p className="mt-2 text-sm text-zinc-500">This service, today</p>
      </div>
      {error ? <p role="alert" className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">Live status unavailable: {error}</p> : null}
      <p className="sm:col-span-2 text-xs text-zinc-500">{updatedAt ? `Updated at ${updatedAt} Kigali time. Refreshes every 12 seconds.` : 'Connecting to the live queue…'}</p>
    </section>
  );
}
