'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export type OfficerActionState = { error?: string; success?: string };
const uuid = z.string().uuid('Choose a valid item.');
function text(formData: FormData, key: string) { const item = formData.get(key); return typeof item === 'string' ? item : ''; }
function zodError(error: z.ZodError) { return error.issues[0]?.message ?? 'Check your information and try again.'; }

export async function registerWalkInAction(_state: OfficerActionState, formData: FormData): Promise<OfficerActionState> {
  const parsed = z.object({ serviceId: uuid, name: z.string().trim().min(2, 'Enter the visitor’s name.'), phone: z.string().trim().max(24).optional() }).safeParse({ serviceId: text(formData, 'serviceId'), name: text(formData, 'name'), phone: text(formData, 'phone') || undefined });
  if (!parsed.success) return { error: zodError(parsed.error) };
  await requireRole('officer');
  const supabase = await createClient();
  const { data: entryId, error } = await supabase.rpc('register_walk_in', { p_service_id: parsed.data.serviceId, p_name: parsed.data.name, p_phone: parsed.data.phone ?? null });
  if (error) return { error: error.message };
  const { data: entry } = await supabase.from('queue_entries').select('ticket').eq('id', entryId).maybeSingle();
  revalidatePath('/officer');
  revalidatePath('/officer/queue');
  return { success: entry?.ticket ? `Walk-in registered. Ticket ${entry.ticket}.` : 'Walk-in registered and added to the queue.' };
}

export async function callNextAction(_state: OfficerActionState, formData: FormData): Promise<OfficerActionState> {
  const parsed = z.object({ serviceId: uuid, counterId: z.string().optional() }).safeParse({ serviceId: text(formData, 'serviceId'), counterId: text(formData, 'counterId') || undefined });
  if (!parsed.success) return { error: zodError(parsed.error) };
  await requireRole('officer');
  const supabase = await createClient();
  const { data: entryId, error } = await supabase.rpc('call_next', { p_service_id: parsed.data.serviceId, p_counter_id: parsed.data.counterId ?? null });
  if (error) return { error: error.message };
  revalidatePath('/officer');
  revalidatePath('/officer/queue');
  if (!entryId) return { success: 'No one is waiting for this service right now.' };
  const { data: entry } = await supabase.from('queue_entries').select('ticket').eq('id', entryId).maybeSingle();
  return { success: entry?.ticket ? `Now calling ${entry.ticket}.` : 'The next visitor has been called.' };
}

export async function setCounterOpenAction(_state: OfficerActionState, formData: FormData): Promise<OfficerActionState> {
  const parsed = z.object({ counterId: uuid, isOpen: z.enum(['true', 'false']) }).safeParse({
    counterId: text(formData, 'counterId'),
    isOpen: text(formData, 'isOpen'),
  });
  if (!parsed.success) return { error: zodError(parsed.error) };
  await requireRole('officer');
  const supabase = await createClient();
  const isOpen = parsed.data.isOpen === 'true';
  const { error } = await supabase.rpc('set_counter_open', { p_counter_id: parsed.data.counterId, p_is_open: isOpen });
  if (error) return { error: error.message };
  revalidatePath('/officer');
  revalidatePath('/officer/queue');
  return { success: isOpen ? 'Counter opened.' : 'Counter paused.' };
}

export async function updateQueueStatusAction(_state: OfficerActionState, formData: FormData): Promise<OfficerActionState> {
  const parsed = z.object({ entryId: uuid, status: z.enum(['serving', 'completed', 'skipped', 'no_show', 'cancelled']) }).safeParse({ entryId: text(formData, 'entryId'), status: text(formData, 'status') });
  if (!parsed.success) return { error: zodError(parsed.error) };
  await requireRole('officer');
  const supabase = await createClient();
  const { error } = await supabase.rpc('update_queue_status', { p_entry_id: parsed.data.entryId, p_status: parsed.data.status });
  if (error) return { error: error.message };
  revalidatePath('/officer');
  revalidatePath('/officer/queue');
  revalidatePath('/officer/appointments');
  return { success: `Queue status updated to ${parsed.data.status.replaceAll('_', ' ')}.` };
}
