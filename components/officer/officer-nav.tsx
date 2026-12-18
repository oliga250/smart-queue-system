import Link from 'next/link';

const links = [['/officer', 'Dashboard'], ['/officer/queue', 'Queue'], ['/officer/appointments', 'Appointments'], ['/officer/walk-in', 'Register walk-in']];

export function OfficerNav() {
  return <nav aria-label="Officer workspace" className="border-b border-zinc-200 bg-white"><div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">{links.map(([href, label]) => <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-teal-50 hover:text-teal-900">{label}</Link>)}</div></nav>;
}
