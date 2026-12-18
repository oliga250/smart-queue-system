import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { QueueStatus } from '@/components/citizen/queue-status';
import { createClient } from '@/lib/supabase/server';

async function QueueEntry({ entryId }: { entryId: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase.from('queue_entries').select('id, ticket, status').eq('id', entryId).maybeSingle();
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Queue status could not be loaded: {error.message}</p>;
  if (!data) notFound();
  return <QueueStatus entryId={data.id} initialTicket={data.ticket} initialStatus={data.status} />;
}

async function QueuePageContent({ params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  return <QueueEntry entryId={entryId} />;
}

export default function CitizenQueuePage({ params }: PageProps<'/citizen/queue/[entryId]'>) {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6"><div className="mb-6"><Link className="text-sm font-semibold text-teal-800 hover:underline" href="/citizen/appointments">← My appointments</Link><h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-950">Queue status</h1><p className="mt-2 text-zinc-600">Your ticket and live position at the service center.</p></div><Suspense fallback={<p className="text-sm text-zinc-500">Loading your queue ticket…</p>}><QueuePageContent params={params} /></Suspense></main>;
}
