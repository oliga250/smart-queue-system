import { Suspense } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { AdminCard, AdminPage } from '@/app/admin/_components/display';

async function AdminOverviewContent() {
  const supabase = await createClient();
  const [users, services, appointments, waiting] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('services').select('id', { count: 'exact', head: true }),
    supabase.from('appointments').select('id', { count: 'exact', head: true }),
    supabase.from('queue_entries').select('id', { count: 'exact', head: true }).eq('status', 'waiting'),
  ]);
  const error = users.error ?? services.error ?? appointments.error ?? waiting.error;
  if (error) return <p role="alert" className="rounded-xl bg-red-50 p-5 text-sm text-red-800">Dashboard data could not be loaded: {error.message}</p>;

  const stats = [
    ['Registered users', users.count ?? 0],
    ['Services', services.count ?? 0],
    ['Appointments', appointments.count ?? 0],
    ['Waiting in queues', waiting.count ?? 0],
  ];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, count]) => <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">{label}</p><p className="mt-3 text-3xl font-bold text-zinc-950">{count}</p></div>)}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <AdminCard title="Manage the system">
          <ul className="space-y-3 text-sm">
            <li><Link className="font-semibold text-teal-800 hover:underline" href="/admin/users">Review accounts and roles →</Link></li>
            <li><Link className="font-semibold text-teal-800 hover:underline" href="/admin/services">Manage services, counters and officer assignments →</Link></li>
            <li><Link className="font-semibold text-teal-800 hover:underline" href="/admin/schedules">Set working hours, holidays and appointment slots →</Link></li>
            <li><Link className="font-semibold text-teal-800 hover:underline" href="/admin/audit-logs">Review audit events →</Link></li>
          </ul>
        </AdminCard>
        <AdminCard title="Administration access">
          <p className="text-sm leading-6 text-zinc-600">Changes to user roles are recorded in the database audit log. Assign an officer role before assigning services and counters.</p>
        </AdminCard>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  return <AdminPage title="Overview" description="Monitor accounts, services, appointments and queues."><Suspense fallback={<p className="text-sm text-zinc-500">Loading administration data…</p>}><AdminOverviewContent /></Suspense></AdminPage>;
}
