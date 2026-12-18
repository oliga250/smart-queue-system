import { Suspense } from 'react';
import Link from 'next/link';
import { getActiveServices } from '@/lib/services';

async function QueueServiceList() {
  const { services, error } = await getActiveServices();
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-800">The service list could not be loaded: {error}</p>;
  if (!services.length) return <p className="rounded-xl border border-zinc-200 bg-white p-5 text-zinc-600">No active services are available.</p>;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <Link key={service.id} href={`/queue/${service.id}`} className="rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-teal-700 hover:shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-800">Service {service.code}</span>
          <h2 className="mt-2 font-semibold text-zinc-900">{service.name}</h2>
          <span className="mt-4 inline-block text-sm font-semibold text-teal-800">Open live board →</span>
        </Link>
      ))}
    </div>
  );
}

export default function QueueBoardPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Live queue</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">Choose a service queue</h1>
      <p className="mt-3 text-zinc-600">Queue boards refresh automatically and are available without signing in.</p>
      <section className="mt-8" aria-label="Service queues"><Suspense fallback={<p className="text-sm text-zinc-500">Loading service queues…</p>}><QueueServiceList /></Suspense></section>
    </main>
  );
}
