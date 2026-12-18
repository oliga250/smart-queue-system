'use server';

import { z } from 'zod';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { getDashboardPath, type UserRole } from '@/lib/auth';

export type AuthActionState = {
  error?: string;
  success?: string;
};

const credentialsSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

const registrationSchema = credentialsSchema.extend({
  fullName: z.string().trim().min(2, 'Enter your full name.'),
  phone: z.string().trim().min(7, 'Enter a valid phone number.').max(24, 'Phone number is too long.'),
}).extend({
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

const emailSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

const passwordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Passwords do not match.',
});

function getString(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

export async function registerAction(_state: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = registrationSchema.safeParse({
    fullName: getString(formData, 'fullName'),
    phone: getString(formData, 'phone'),
    email: getString(formData, 'email'),
    password: getString(formData, 'password'),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check your details and try again.' };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.fullName, phone: parsed.data.phone } },
  });

  if (error) return { error: error.message };
  if (data.session) redirect('/citizen');
  return { success: 'Your account was created. Check your email to confirm it, then sign in.' };
}

export async function loginAction(_state: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = credentialsSchema.safeParse({
    email: getString(formData, 'email'),
    password: getString(formData, 'password'),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Enter your email and password.' };

  const supabase = await createClient();
  const { error: loginError } = await supabase.auth.signInWithPassword(parsed.data);
  if (loginError) return { error: 'Email or password is incorrect. Check your details and try again.' };

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (claimsError || typeof userId !== 'string') {
    return { error: 'We could not verify your account. Please try signing in again.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (profileError || !profile || !['citizen', 'officer', 'admin'].includes(profile.role)) {
    await supabase.auth.signOut();
    return { error: 'Your account profile is not ready. Contact an administrator.' };
  }

  redirect(getDashboardPath(profile.role as UserRole));
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

export async function forgotPasswordAction(_state: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = emailSchema.safeParse({ email: getString(formData, 'email') });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.' };

  const supabase = await createClient();
  const requestHeaders = await headers();
  const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host');
  const protocol = requestHeaders.get('x-forwarded-proto') ?? 'http';
  const baseUrl = host ? `${protocol}://${host}` : 'http://localhost:3000';
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
  });

  if (error) return { error: 'We could not send a reset email. Check the address and try again.' };
  return { success: 'If that email is registered, a password reset link is on its way.' };
}

export async function resetPasswordAction(_state: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = passwordSchema.safeParse({
    password: getString(formData, 'password'),
    confirmPassword: getString(formData, 'confirmPassword'),
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Check your new password.' };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };

  await supabase.auth.signOut();
  redirect('/login?passwordUpdated=1');
}
