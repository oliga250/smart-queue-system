'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export type CitizenActionState = { error?: string; success?: string };
const uuid = z.string().uuid('Choose a valid item.');
function text(formData: FormData, key: string) { const item = formData.get(key); return typeof item === 'string' ? item : ''; }
function getError(error: z.ZodError) { return error.issues[0]?.message ?? 'Check your information and try again.'; }

export async function bookAppointmentAction(_state: CitizenActionState, formData: FormData): Promise<CitizenActionState> {
  const parsed = uuid.safeParse(text(formData, 'slotId'));
  if (!parsed.success) return { error: getError(parsed.error) };
  await requireRole('citizen');
  const supabase = await createClient();
  const { error } = await supabase.rpc('book_appointment', { p_slot_id: parsed.data });
  if (error) return { error: error.message };
  revalidatePath('/citizen');
  revalidatePath('/citizen/appointments');
  return { success: 'Appointment booked. You can see it in My appointments.' };
}

export async function cancelAppointmentAction(_state: CitizenActionState, formData: FormData): Promise<CitizenActionState> {
  const parsed = uuid.safeParse(text(formData, 'appointmentId'));
  if (!parsed.success) return { error: getError(parsed.error) };
  await requireRole('citizen');
  const supabase = await createClient();
  const { error } = await supabase.rpc('cancel_appointment', { p_appointment_id: parsed.data });
  if (error) return { error: error.message };
  revalidatePath('/citizen');
  revalidatePath('/citizen/appointments');
  return { success: 'Appointment cancelled.' };
}

export async function rescheduleAppointmentAction(_state: CitizenActionState, formData: FormData): Promise<CitizenActionState> {
  const parsed = z.object({ appointmentId: uuid, slotId: uuid }).safeParse({ appointmentId: text(formData, 'appointmentId'), slotId: text(formData, 'slotId') });
  if (!parsed.success) return { error: getError(parsed.error) };
  await requireRole('citizen');
  const supabase = await createClient();
  const { error } = await supabase.rpc('reschedule_appointment', { p_appointment_id: parsed.data.appointmentId, p_new_slot_id: parsed.data.slotId });
  if (error) return { error: error.message };
  revalidatePath('/citizen');
  revalidatePath('/citizen/appointments');
  return { success: 'Appointment rescheduled.' };
}

export async function checkInAction(_state: CitizenActionState, formData: FormData): Promise<CitizenActionState> {
  const parsed = uuid.safeParse(text(formData, 'appointmentId'));
  if (!parsed.success) return { error: getError(parsed.error) };
  await requireRole('citizen');
  const supabase = await createClient();
  const { data: queueEntryId, error } = await supabase.rpc('check_in', { p_appointment_id: parsed.data });
  if (error) return { error: error.message };
  if (!queueEntryId) return { error: 'Check-in did not return a queue ticket. Please try again.' };
  revalidatePath('/citizen');
  revalidatePath('/citizen/appointments');
  redirect(`/citizen/queue/${queueEntryId}`);
}

export async function updateProfileAction(_state: CitizenActionState, formData: FormData): Promise<CitizenActionState> {
  const parsed = z.object({ fullName: z.string().trim().min(2, 'Name must be at least 2 characters.'), phone: z.string().trim().min(7, 'Enter a valid phone number.').max(24, 'Phone number is too long.') }).safeParse({ fullName: text(formData, 'fullName'), phone: text(formData, 'phone') });
  if (!parsed.success) return { error: getError(parsed.error) };
  const user = await requireRole('citizen');
  const supabase = await createClient();
  const { error } = await supabase.from('profiles').update({ full_name: parsed.data.fullName, phone: parsed.data.phone }).eq('id', user.id);
  if (error) return { error: error.message };
  revalidatePath('/citizen/profile');
  revalidatePath('/citizen');
  return { success: 'Profile updated.' };
}
