import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import type { PublicService } from '@/lib/services';

export function ServiceCard({ service, showBooking = false }: { service: PublicService; showBooking?: boolean }) {
  return (
    <Card className="flex h-full flex-col">
      <CardContent className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-4">
          <span className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-800">{service.code}</span>
          <span className="text-xs font-medium text-zinc-500">About {service.duration_minutes} min</span>
        </div>
        <h2 className="mt-5 text-lg font-semibold text-zinc-900">{service.name}</h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-zinc-600">{service.description || 'Visit this service desk for public assistance.'}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="text-sm font-semibold text-teal-800 hover:underline" href={`/queue/${service.id}`}>View live queue <span aria-hidden="true">→</span></Link>
          {showBooking && <Link className="text-sm font-semibold text-teal-800 hover:underline" href={`/services/${service.id}`}>Service details</Link>}
        </div>
      </CardContent>
    </Card>
  );
}
