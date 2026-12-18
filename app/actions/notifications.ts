'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export type NotificationActionState = { error?: string; success?: string };

export async function markNotificationReadAction(_state: NotificationActionState, formData: FormData): Promise<NotificationActionState> {
  const parsed = z.string().uuid().safeParse(formData.get('notificationId'));
  if (!parsed.success) return { error: 'Choose a valid notification.' };
  const user = await requireRole('citizen');
  const supabase = await createClient();
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', parsed.data).eq('user_id', user.id);
  if (error) return { error: error.message };
  revalidatePath('/citizen/notifications');
  return { success: 'Marked as read.' };
}
