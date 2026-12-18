import type { ReactNode } from 'react';

export function AuthPanel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">Smart Queue</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-950">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">{description}</p>
        <div className="mt-7">{children}</div>
      </section>
    </main>
  );
}
