import { Suspense } from 'react';
import { WalkInForm } from '@/components/officer/officer-actions';
import { getOfficerAssignments } from '@/lib/officer';

async function WalkInContent() {
  const { assignments, error } = await getOfficerAssignments();
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Assigned services could not be loaded: {error}</p>;
  return <WalkInForm services={assignments.map(({ serviceId: id, serviceName: name }) => ({ id, name }))} />;
}

export default function OfficerWalkInPage() {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Service officer</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Register a walk-in</h1><p className="mt-2 mb-7 text-zinc-600">Add a visitor to one of your assigned service queues.</p><Suspense fallback={<p className="text-sm text-zinc-500">Loading your services…</p>}><WalkInContent /></Suspense></main>;
}
