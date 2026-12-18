import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { AdminCard, AdminPage, DataTable, EmptyState } from '@/app/admin/_components/display';

async function AuditLogTable() {
  const supabase = await createClient();
  const { data: logs, error } = await supabase.from('audit_logs').select('id, actor_id, action, entity, entity_id, details, created_at').order('created_at', { ascending: false }).limit(200);
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Audit logs could not be loaded: {error.message}</p>;
  if (!logs?.length) return <EmptyState>No audit events have been recorded.</EmptyState>;

  return <DataTable headers={['Time (Kigali)', 'Actor', 'Action', 'Record', 'Details']}>
    {logs.map((log) => <tr key={log.id}>
      <td className="whitespace-nowrap px-3 py-3 text-zinc-600">{new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Kigali' }).format(new Date(log.created_at))}</td>
      <td className="max-w-40 break-all px-3 py-3 font-mono text-xs text-zinc-600">{log.actor_id ?? 'System'}</td>
      <td className="px-3 py-3 font-medium text-zinc-900">{log.action}</td>
      <td className="px-3 py-3 text-zinc-600">{log.entity ? `${log.entity}${log.entity_id ? ` · ${log.entity_id}` : ''}` : '—'}</td>
      <td className="max-w-md break-words px-3 py-3 text-xs text-zinc-600">{log.details ? JSON.stringify(log.details) : '—'}</td>
    </tr>)}
  </DataTable>;
}

export default function AdminAuditLogsPage() {
  return <AdminPage title="Audit logs" description="Review administrative changes recorded by the database."><AdminCard title="Recent events"><Suspense fallback={<p className="text-sm text-zinc-500">Loading audit events…</p>}><AuditLogTable /></Suspense></AdminCard></AdminPage>;
}
