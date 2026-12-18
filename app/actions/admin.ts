'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export type AdminActionState = { error?: string; success?: string };

const uuid = z.string().uuid('Choose a valid record.');
const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Service name must be at least 2 characters.'),
  code: z.string().trim().regex(/^[A-Z0-9]{1,6}$/, 'Use 1–6 uppercase letters or numbers for the service code.'),
  description: z.string().trim().max(500).optional(),
  duration: z.coerce.number().int().min(1, 'Duration must be at least one minute.'),
});
const counterSchema = z.object({ id: z.string().optional(), serviceId: uuid, name: z.string().trim().min(2, 'Enter a counter name.'), isOpen: z.boolean() });
const assignmentSchema = z.object({ id: z.string().optional(), officerId: uuid, serviceId: uuid, counterId: z.string().optional() });
const workingHoursSchema = z.object({ id: z.string().optional(), serviceId: uuid, weekday: z.coerce.number().int().min(0).max(6), openTime: z.string().regex(/^\d{2}:\d{2}$/), closeTime: z.string().regex(/^\d{2}:\d{2}$/), slotMinutes: z.coerce.number().int().min(1).max(480), capacity: z.coerce.number().int().min(1).max(500) });
const holidaySchema = z.object({ id: z.string().optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date.'), name: z.string().trim().min(2, 'Enter a holiday name.') });

function value(formData: FormData, key: string) {
  const item = formData.get(key);
  return typeof item === 'string' ? item : '';
}
function checkbox(formData: FormData, key: string) { return formData.get(key) === 'on'; }
function parsedError(error: z.ZodError) { return error.issues[0]?.message ?? 'Check the information and try again.'; }
async function adminClient() {
  await requireRole('admin');
  return createClient();
}
async function dbError(error: { message: string } | null, success: string, paths: string[]): Promise<AdminActionState> {
  if (error) return { error: error.message };
  paths.forEach((path) => revalidatePath(path));
  return { success };
}

export async function saveServiceAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = serviceSchema.safeParse({ id: value(formData, 'id'), name: value(formData, 'name'), code: value(formData, 'code').toUpperCase(), description: value(formData, 'description'), duration: value(formData, 'duration') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const supabase = await adminClient();
  const fields = { name: parsed.data.name, code: parsed.data.code, description: parsed.data.description || null, duration_minutes: parsed.data.duration };
  const result = parsed.data.id
    ? await supabase.from('services').update(fields).eq('id', parsed.data.id)
    : await supabase.from('services').insert(fields);
  return dbError(result.error, parsed.data.id ? 'Service updated.' : 'Service added.', ['/admin', '/admin/services', '/services']);
}

export async function setServiceActiveAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = uuid.safeParse(value(formData, 'id'));
  if (!id.success) return { error: parsedError(id.error) };
  const supabase = await adminClient();
  const result = await supabase.from('services').update({ is_active: checkbox(formData, 'is_active') }).eq('id', id.data);
  return dbError(result.error, 'Service availability updated.', ['/admin/services', '/services', '/queue']);
}

export async function saveCounterAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = counterSchema.safeParse({ id: value(formData, 'id'), serviceId: value(formData, 'serviceId'), name: value(formData, 'name'), isOpen: checkbox(formData, 'isOpen') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const supabase = await adminClient();
  const fields = { service_id: parsed.data.serviceId, name: parsed.data.name, is_open: parsed.data.isOpen };
  const result = parsed.data.id
    ? await supabase.from('counters').update(fields).eq('id', parsed.data.id)
    : await supabase.from('counters').insert(fields);
  return dbError(result.error, parsed.data.id ? 'Counter updated.' : 'Counter added.', ['/admin/counters']);
}

export async function deleteCounterAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = uuid.safeParse(value(formData, 'id'));
  if (!id.success) return { error: parsedError(id.error) };
  const supabase = await adminClient();
  return dbError((await supabase.from('counters').delete().eq('id', id.data)).error, 'Counter removed.', ['/admin/counters']);
}

export async function saveAssignmentAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = assignmentSchema.safeParse({ id: value(formData, 'id'), officerId: value(formData, 'officerId'), serviceId: value(formData, 'serviceId'), counterId: value(formData, 'counterId') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const supabase = await adminClient();
  const { data: officer, error: officerError } = await supabase.from('profiles').select('role').eq('id', parsed.data.officerId).maybeSingle();
  if (officerError) return { error: officerError.message };
  if (officer?.role !== 'officer') return { error: 'Change this account to the officer role before assigning services.' };
  const fields = { officer_id: parsed.data.officerId, service_id: parsed.data.serviceId, counter_id: parsed.data.counterId || null };
  const result = parsed.data.id
    ? await supabase.from('officer_assignments').update(fields).eq('id', parsed.data.id)
    : await supabase.from('officer_assignments').insert(fields);
  return dbError(result.error, 'Officer assignment saved.', ['/admin/services', '/admin/users']);
}

export async function deleteAssignmentAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = uuid.safeParse(value(formData, 'id'));
  if (!id.success) return { error: parsedError(id.error) };
  const supabase = await adminClient();
  return dbError((await supabase.from('officer_assignments').delete().eq('id', id.data)).error, 'Officer assignment removed.', ['/admin/services']);
}

export async function saveWorkingHoursAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = workingHoursSchema.safeParse({ id: value(formData, 'id'), serviceId: value(formData, 'serviceId'), weekday: value(formData, 'weekday'), openTime: value(formData, 'openTime'), closeTime: value(formData, 'closeTime'), slotMinutes: value(formData, 'slotMinutes'), capacity: value(formData, 'capacity') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  if (parsed.data.closeTime <= parsed.data.openTime) return { error: 'Closing time must be after opening time.' };
  const supabase = await adminClient();
  const fields = { service_id: parsed.data.serviceId, weekday: parsed.data.weekday, open_time: parsed.data.openTime, close_time: parsed.data.closeTime, slot_minutes: parsed.data.slotMinutes, capacity_per_slot: parsed.data.capacity };
  const result = parsed.data.id
    ? await supabase.from('working_hours').update(fields).eq('id', parsed.data.id)
    : await supabase.from('working_hours').insert(fields);
  return dbError(result.error, 'Working hours saved.', ['/admin/schedules']);
}

export async function deleteWorkingHoursAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = uuid.safeParse(value(formData, 'id'));
  if (!id.success) return { error: parsedError(id.error) };
  const supabase = await adminClient();
  return dbError((await supabase.from('working_hours').delete().eq('id', id.data)).error, 'Working hours removed.', ['/admin/schedules']);
}

export async function saveHolidayAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = holidaySchema.safeParse({ id: value(formData, 'id'), date: value(formData, 'date'), name: value(formData, 'name') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const supabase = await adminClient();
  const result = parsed.data.id
    ? await supabase.from('holidays').update({ holiday_date: parsed.data.date, name: parsed.data.name }).eq('id', parsed.data.id)
    : await supabase.from('holidays').insert({ holiday_date: parsed.data.date, name: parsed.data.name });
  return dbError(result.error, parsed.data.id ? 'Holiday updated.' : 'Holiday added.', ['/admin/schedules']);
}

export async function deleteHolidayAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const id = uuid.safeParse(value(formData, 'id'));
  if (!id.success) return { error: parsedError(id.error) };
  const supabase = await adminClient();
  return dbError((await supabase.from('holidays').delete().eq('id', id.data)).error, 'Holiday removed.', ['/admin/schedules']);
}

export async function generateSlotsAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const schema = z.object({ serviceId: uuid, from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });
  const parsed = schema.safeParse({ serviceId: value(formData, 'serviceId'), from: value(formData, 'from'), to: value(formData, 'to') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const supabase = await adminClient();
  const { error } = await supabase.rpc('generate_slots', { p_service_id: parsed.data.serviceId, p_from: parsed.data.from, p_to: parsed.data.to });
  return dbError(error, 'Appointment slots generated.', ['/admin/schedules', '/citizen/book']);
}

export async function changeUserRoleAction(_state: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const parsed = z.object({ userId: uuid, role: z.enum(['citizen', 'officer', 'admin']) }).safeParse({ userId: value(formData, 'userId'), role: value(formData, 'role') });
  if (!parsed.success) return { error: parsedError(parsed.error) };
  const admin = await requireRole('admin');
  if (admin.id === parsed.data.userId) return { error: 'You cannot change your own role.' };
  const supabase = await createClient();
  const { error } = await supabase.from('profiles').update({ role: parsed.data.role }).eq('id', parsed.data.userId);
  return dbError(error, 'User role updated.', ['/admin/users', '/admin/services']);
}
