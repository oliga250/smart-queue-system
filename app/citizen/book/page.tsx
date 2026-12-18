import { Suspense } from 'react';
import { BookingForm } from '@/components/citizen/booking-form';
import { getActiveServices } from '@/lib/services';

async function BookingContent() {
  const { services, error } = await getActiveServices();
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">Services could not be loaded: {error}</p>;
  if (!services.length) return <p className="rounded-xl border border-zinc-200 bg-white p-5 text-zinc-600">No active services are available for booking.</p>;
  return <BookingForm services={services} />;
}

export default function CitizenBookPage() {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Appointments</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Book a service</h1><p className="mt-2 mb-7 text-zinc-600">Choose a service and date to see current appointment availability.</p><Suspense fallback={<p className="text-sm text-zinc-500">Loading services…</p>}><BookingContent /></Suspense></main>;
}
