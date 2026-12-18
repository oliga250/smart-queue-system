import Link from 'next/link';
import { Suspense } from 'react';
import { ServiceList } from '@/components/public/service-list';

export default function Home() {
  return (
    <main className="flex-1">
      <section className="overflow-hidden bg-teal-950 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-200">Public service, made simpler</p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">Spend less time waiting. Get more done.</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-teal-100">Book an appointment, check service availability, and follow your place in the queue from your phone.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/services" className="rounded-lg bg-white px-5 py-3 text-sm font-bold text-teal-950 transition hover:bg-teal-50">Explore services</Link>
              <Link href="/queue" className="rounded-lg border border-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-900">View live queues</Link>
            </div>
          </div>
          <div className="rounded-3xl border border-teal-800 bg-teal-900/70 p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-teal-800 pb-5">
              <div><p className="text-sm text-teal-200">Your visit</p><p className="mt-1 text-lg font-semibold">One clear journey</p></div>
              <span className="flex size-12 items-center justify-center rounded-2xl bg-teal-700 text-xl" aria-hidden="true">✓</span>
            </div>
            <ol className="mt-6 space-y-5">
              {[
                ['01', 'Choose a service', 'Find the right public service center.'],
                ['02', 'Book a time', 'Choose an available appointment slot.'],
                ['03', 'Follow your queue', 'Know when it is your turn.'],
              ].map(([number, title, description]) => (
                <li key={number} className="flex gap-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-800 text-xs font-bold text-teal-100">{number}</span>
                  <div><p className="font-semibold">{title}</p><p className="mt-1 text-sm text-teal-200">{description}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Get started</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950">Available services</h2></div>
          <Link href="/services" className="text-sm font-semibold text-teal-800 hover:underline">See all services →</Link>
        </div>
        <div className="mt-6"><Suspense fallback={<p className="text-sm text-zinc-500">Loading available services…</p>}><ServiceList /></Suspense></div>
      </section>
    </main>
  );
}
