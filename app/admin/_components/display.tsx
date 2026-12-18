import type { ReactNode } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export function AdminPage({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8"><div className="mb-7"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Administration</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">{title}</h1><p className="mt-2 text-zinc-600">{description}</p></div>{children}</main>;
}

export function AdminCard({ title, children }: { title: string; children: ReactNode }) {
  return <Card><CardHeader><h2 className="font-semibold text-zinc-900">{title}</h2></CardHeader><CardContent>{children}</CardContent></Card>;
}

export function DataTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500"><tr>{headers.map((header) => <th key={header} className="px-3 py-3 font-semibold">{header}</th>)}</tr></thead><tbody className="divide-y divide-zinc-100">{children}</tbody></table></div>;
}

export function EmptyState({ children }: { children: string }) {
  return <p className="rounded-lg bg-zinc-50 p-4 text-sm text-zinc-600">{children}</p>;
}

export function relationValue(value: unknown, field: string) {
  const record = Array.isArray(value) ? value[0] : value;
  if (!record || typeof record !== 'object') return '—';
  const fieldValue = (record as Record<string, unknown>)[field];
  return typeof fieldValue === 'string' ? fieldValue : '—';
}
