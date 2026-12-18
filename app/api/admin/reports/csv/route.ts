import { NextResponse, type NextRequest } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getReportData } from '@/lib/reports';

function csvCell(value: unknown) {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  await requireRole('admin');
  const params = request.nextUrl.searchParams;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Kigali', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const from = params.get('from') ?? today;
  const to = params.get('to') ?? today;
  const service = params.get('service') ?? undefined;
  if (!datePattern.test(from) || !datePattern.test(to) || from > to) {
    return NextResponse.json({ error: 'Choose a valid date range.' }, { status: 400 });
  }
  const report = await getReportData({ from, to, serviceId: service });
  if (report.error) return NextResponse.json({ error: report.error }, { status: 500 });

  const serviceNames = new Map(report.services.map((item) => [item.id, item.name]));
  const header = ['Ticket', 'Date (Africa/Kigali)', 'Service', 'Status', 'Created at', 'Called at', 'Started at', 'Completed at'];
  const rows = (report.rows as unknown as Array<{ ticket: string; queue_date: string; service_id: string; status: string; created_at: string; called_at: string | null; started_at: string | null; completed_at: string | null }>).map((row) => [row.ticket, row.queue_date, serviceNames.get(row.service_id) ?? '', row.status, row.created_at, row.called_at, row.started_at, row.completed_at]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="smart-queue-report-${from}-to-${to}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
