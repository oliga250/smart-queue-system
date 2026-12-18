import { Suspense } from 'react';
import { AdminCard, AdminPage } from '@/app/admin/_components/display';
import { getReportData, calculateMetrics } from '@/lib/reports';
import { Select, Input, Label } from '@/components/ui/form-controls';

type Search = { from?: string; to?: string; service?: string };
function todayKigali() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function isDate(value: string) { return /^\d{4}-\d{2}-\d{2}$/.test(value); }

async function ReportsContent({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const today = todayKigali();
  const from = search.from && isDate(search.from) ? search.from : today;
  const to = search.to && isDate(search.to) ? search.to : today;
  const serviceId = search.service;
  if (from > to) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">The start date must be on or before the end date.</p>;

  const report = await getReportData({ from, to, serviceId });
  if (report.error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Report could not be loaded: {report.error}</p>;
  const rows = report.rows as unknown as Array<{ id: string; ticket: string; queue_date: string; status: string; created_at: string; called_at: string | null; started_at: string | null; completed_at: string | null }>;
  const metrics = calculateMetrics(rows, report.cancelledAppointments);
  const statusCounts = ['waiting', 'called', 'serving', 'completed', 'skipped', 'no_show', 'cancelled'].map((status) => ({ status, count: rows.filter((row) => row.status === status).length }));
  const maxCount = Math.max(1, ...statusCounts.map((item) => item.count));
  const exportUrl = `/api/admin/reports/csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${serviceId ? `&service=${encodeURIComponent(serviceId)}` : ''}`;
  const stats = [
    ['Total visitors', metrics.total],
    ['Completed', metrics.completed],
    ['Cancelled', metrics.cancelled],
    ['No-shows', metrics.noShows],
    ['Average waiting', metrics.averageWait === null ? '—' : `${metrics.averageWait} min`],
    ['Average service', metrics.averageService === null ? '—' : `${metrics.averageService} min`],
  ];

  return <>
    <AdminCard title="Filter report">
      <form className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4" method="get">
        <div><Label htmlFor="from">From</Label><Input id="from" name="from" type="date" defaultValue={from} required /></div>
        <div><Label htmlFor="to">To</Label><Input id="to" name="to" type="date" defaultValue={to} required /></div>
        <div><Label htmlFor="service">Service</Label><Select id="service" name="service" defaultValue={serviceId ?? ''}><option value="">All services</option>{report.services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
        <button className="min-h-10 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800" type="submit">Apply filters</button>
      </form>
      <p className="mt-3 text-xs text-zinc-500">Dates use Africa/Kigali. Average times use completed/called queue records.</p>
    </AdminCard>

    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map(([label, value]) => <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-5"><p className="text-sm text-zinc-600">{label}</p><p className="mt-2 text-3xl font-bold text-zinc-950">{value}</p></div>)}</div>

    <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_auto]">
      <AdminCard title="Queue activity chart">
        <div role="img" aria-label="Queue entries by status" className="space-y-4">{statusCounts.map(({ status, count }) => <div key={status} className="grid grid-cols-[90px_1fr_40px] items-center gap-3 text-sm"><span className="capitalize text-zinc-600">{status.replaceAll('_', ' ')}</span><div className="h-3 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-teal-700" style={{ width: `${(count / maxCount) * 100}%` }} /></div><span className="text-right font-semibold text-zinc-900">{count}</span></div>)}</div>
      </AdminCard>
      <AdminCard title="Export"><p className="mb-4 max-w-xs text-sm leading-6 text-zinc-600">Download the filtered queue entries as a CSV file for spreadsheet analysis.</p><a className="inline-flex min-h-10 items-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 hover:bg-zinc-50" href={exportUrl}>Download CSV</a></AdminCard>
    </div>
  </>;
}

export default function AdminReportsPage({ searchParams }: PageProps<'/admin/reports'>) {
  return <AdminPage title="Reports" description="Review visitor and queue performance by date range and service."><Suspense fallback={<p className="text-sm text-zinc-500">Loading report…</p>}><ReportsContent searchParams={searchParams} /></Suspense></AdminPage>;
}
