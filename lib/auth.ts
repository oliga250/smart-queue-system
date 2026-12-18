import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type UserRole = 'citizen' | 'officer' | 'admin';

export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  role: UserRole;
};

const dashboardByRole: Record<UserRole, string> = {
  citizen: '/citizen',
  officer: '/officer',
  admin: '/admin',
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    const claims = claimsData?.claims;
    const userId = claims?.sub;

    if (claimsError || typeof userId !== 'string') return null;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role')
      .eq('id', userId)
      .maybeSingle();

    if (error || !profile || !['citizen', 'officer', 'admin'].includes(profile.role)) return null;

    return {
      id: profile.id,
      email: typeof claims?.email === 'string' ? claims.email : null,
      fullName: profile.full_name,
      phone: profile.phone,
      role: profile.role as UserRole,
    };
  } catch {
    return null;
  }
}

export async function requireRole(role: UserRole): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) redirect('/login');
  if (user.role !== role) redirect(dashboardByRole[user.role]);

  return user;
}

export function getDashboardPath(role: UserRole) {
  return dashboardByRole[role];
}
