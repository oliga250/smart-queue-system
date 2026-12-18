import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { MarkNotificationRead } from '@/components/notifications/mark-read';

async function NotificationList() {
  const user = await getCurrentUser();
  if (!user) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Please sign in again to view notifications.</p>;
  const supabase = await createClient();
  const { data: notifications, error } = await supabase.from('notifications').select('id, title, message, is_read, created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100);
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Notifications could not be loaded: {error.message}</p>;
  if (!notifications?.length) return <p className="rounded-xl border border-zinc-200 bg-white p-5 text-zinc-600">You have no notifications yet.</p>;
  return <ul className="space-y-3">{notifications.map((notification) => <li key={notification.id} className={`rounded-2xl border bg-white p-5 ${notification.is_read ? 'border-zinc-200' : 'border-teal-300 shadow-sm'}`}>
    <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2"><h2 className="font-semibold text-zinc-900">{notification.title}</h2>{!notification.is_read && <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-900">New</span>}</div><p className="mt-2 text-sm leading-6 text-zinc-600">{notification.message}</p><p className="mt-2 text-xs text-zinc-500">{new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Kigali' }).format(new Date(notification.created_at))} · Kigali time</p></div>{!notification.is_read && <MarkNotificationRead notificationId={notification.id} />}</div>
  </li>)}</ul>;
}

export default function CitizenNotificationsPage() {
  return <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8"><p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">Your account</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950">Notifications</h1><p className="mt-2 mb-7 text-zinc-600">Booking changes and queue updates for your account.</p><Suspense fallback={<p className="text-sm text-zinc-500">Loading notifications…</p>}><NotificationList /></Suspense></main>;
}
