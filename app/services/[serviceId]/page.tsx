import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getActiveServices } from '@/lib/services';

async function ServiceDetails({ serviceId }: { serviceId: string }) {
  const { services, error } = await getActiveServices();
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-800">Could not load service details: {error}</p>;
  const service = services.find((item) => item.id === serviceId);
  if (!service) notFound();

  return (
    <article className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <Link href="/services" className="text-sm font-semibold text-teal-800 hover:underline">← All services</Link>
      <div className="mt-8 flex size-12 items-center justify-center rounded-xl bg-teal-50 font-bold text-teal-800">{service.code}</div>
      <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-950">{service.name}</h1>
      <p className="mt-3 max-w-2xl leading-7 text-zinc-600">{service.description || 'Contact the center for information about this service.'}</p>
      <p className="mt-5 text-sm text-zinc-600">Estimated service time: about {service.duration_minutes} minutes.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href={`/queue/${service.id}`} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50">View live queue</Link>
        <Link href="/register" className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">Create account to book</Link>
      </div>
    </article>
  );
}

async function ServiceDetailsPageContent({ params }: { params: Promise<{ serviceId: string }> }) {
  const { serviceId } = await params;
  return <ServiceDetails serviceId={serviceId} />;
}

export default function ServiceDetailsPage({ params }: PageProps<'/services/[serviceId]'>) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-12 sm:px-6">
      <Suspense fallback={<p className="text-sm text-zinc-500">Loading service…</p>}><ServiceDetailsPageContent params={params} /></Suspense>
    </main>
  );
}
