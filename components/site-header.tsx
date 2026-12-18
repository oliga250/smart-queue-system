import Link from 'next/link';
import { logoutAction } from '@/app/actions/auth';
import { NotificationBell } from '@/components/notifications/notification-bell';
import { getCurrentUser } from '@/lib/auth';

const roleLinks = {
  citizen: { href: '/citizen', label: 'My dashboard' },
  officer: { href: '/officer', label: 'Officer desk' },
  admin: { href: '/admin', label: 'Administration' },
} as const;

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <nav className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-5 px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <Link href="/" className="flex items-center gap-3" aria-label="Smart Queue home">
          <span className="flex size-10 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white">SQ</span>
          <span className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-zinc-900">Smart Queue</span>
            <span className="hidden text-xs text-zinc-500 sm:block">Public service appointments</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-5">
          <Link href="/services" className="text-sm font-medium text-zinc-600 hover:text-teal-800">Services</Link>
          <Link href="/queue" className="hidden text-sm font-medium text-zinc-600 hover:text-teal-800 sm:inline">Live queue</Link>
          {user ? (
            <>
              <Link href={roleLinks[user.role].href} className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800">
                {roleLinks[user.role].label}
              </Link>
              {user.role === 'citizen' && <NotificationBell userId={user.id} />}
              <form action={logoutAction}>
                <button className="text-xs font-medium text-zinc-600 hover:text-zinc-900 sm:text-sm" type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-800">Sign in</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
