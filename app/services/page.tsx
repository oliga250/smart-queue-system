import { Suspense } from 'react';
import { ServiceList } from '@/components/public/service-list';

export default function ServicesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Public services</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">Choose a service center</h1>
        <p className="mt-3 text-zinc-600">Explore available services and check today’s queue before you visit.</p>
      </div>
      <section className="mt-8" aria-label="Active services">
        <Suspense fallback={<p className="text-sm text-zinc-500">Loading available services…</p>}><ServiceList /></Suspense>
      </section>
    </main>
  );
}
