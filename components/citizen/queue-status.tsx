'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type Ticket = { ticket: string; status: string; queue_number: number };

export function QueueStatus({ entryId, initialTicket, initialStatus }: { entryId: string; initialTicket: string; initialStatus: string }) {
  const [ticket, setTicket] = useState<Ticket>({ ticket: initialTicket, status: initialStatus, queue_number: 0 });
  const [ahead, setAhead] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const supabase = createClient();
      const [{ data: entry, error: entryError }, { data: position, error: positionError }] = await Promise.all([
        supabase.from('queue_entries').select('ticket, status, queue_number').eq('id', entryId).maybeSingle(),
        supabase.rpc('queue_position', { p_entry_id: entryId }),
      ]);
      if (entryError) throw new Error(entryError.message);
      if (positionError) throw new Error(positionError.message);
      if (entry) setTicket(entry as Ticket);
      setAhead(position ?? 0);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update your queue status.');
    }
  }, [entryId]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel(`queue-entry-${entryId}`).on('postgres_changes', {
      event: '*', schema: 'public', table: 'queue_entries', filter: `id=eq.${entryId}`,
    }, () => { void refresh(); }).subscribe();
    const firstRefresh = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 15_000);
    return () => { window.clearTimeout(firstRefresh); window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [entryId, refresh]);

  return (
    <section aria-live="polite" className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-800">Your queue ticket</p>
      <p className="mt-3 text-5xl font-bold tracking-tight text-zinc-950">{ticket.ticket}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-zinc-50 p-4"><p className="text-sm text-zinc-600">Status</p><p className="mt-1 font-semibold capitalize text-zinc-900">{ticket.status.replaceAll('_', ' ')}</p></div>
        <div className="rounded-xl bg-zinc-50 p-4"><p className="text-sm text-zinc-600">People ahead</p><p className="mt-1 font-semibold text-zinc-900">{ahead === null ? 'Updating…' : ahead}</p></div>
      </div>
      {ticket.status === 'called' && <p className="mt-5 rounded-lg bg-amber-50 p-4 font-semibold text-amber-900">It is your turn. Please go to the service counter.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">Live status update failed: {error}</p>}
      <p className="mt-4 text-xs text-zinc-500">This page refreshes when your queue changes and checks again every 15 seconds.</p>
    </section>
  );
}
