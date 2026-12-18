import Link from 'next/link';
import { ServiceCard } from '@/components/public/service-card';
import { getActiveServices } from '@/lib/services';

export async function ServiceList() {
  const { services, error } = await getActiveServices();

  if (error) {
    return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">Services could not be loaded: {error}</p>;
  }

  if (services.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
        <p className="font-medium text-zinc-900">No active services right now</p>
        <p className="mt-1 text-sm text-zinc-600">Please check back later or contact your service center.</p>
        <Link className="mt-4 inline-block text-sm font-semibold text-teal-800 hover:underline" href="/">Go to home</Link>
      </div>
    );
  }

  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map((service) => <ServiceCard key={service.id} service={service} showBooking />)}</div>;
}
