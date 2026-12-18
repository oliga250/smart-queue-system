'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export function NotificationBell({ userId }: { userId: string }) {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const supabase = createClient();
    const refresh = async () => {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('is_read', false);
      setUnread(count ?? 0);
    };
    void refresh();
    const channel = supabase.channel(`notifications-${userId}`).on('postgres_changes', {
      event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}`,
    }, () => { void refresh(); }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [userId]);

  return <Link href="/citizen/notifications" aria-label={unread ? `${unread} unread notifications` : 'Notifications'} className="relative hidden text-sm font-medium text-zinc-600 hover:text-teal-800 sm:inline">
    Notifications
    {unread > 0 && <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
  </Link>;
}
