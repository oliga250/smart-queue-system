import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { QueueMonitor } from '@/components/public/queue-monitor';
import { getActiveServices } from '@/lib/services';

async function ServiceQueue({ serviceId }: { serviceId: string }) {
  const { services, error } = await getActiveServices();
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-800">Could not load this service: {error}</p>;
  const service = services.find((item) => item.id === serviceId);
  if (!service) notFound();

  return (
    <>
      <div className="mb-8">
        <Link href="/queue" className="text-sm font-semibold text-teal-800 hover:underline">← All queues</Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Service {service.code}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">{service.name} queue</h1>
        <p className="mt-2 text-zinc-600">Live waiting information for this public service center.</p>
      </div>
      <QueueMonitor serviceId={service.id} />
    </>
  );
}

async function ServiceQueuePageContent({ params }: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await params;
  return <ServiceQueue serviceId={serviceId} />;
}

export default function ServiceQueuePage({ params }: PageProps<'/queue/[serviceId]'>) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading queue board…</p>}><ServiceQueuePageContent params={params} /></Suspense>
    </main>
  );
}
