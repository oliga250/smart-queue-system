import { Suspense } from 'react';
import { changeUserRoleAction } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/action-form';
import { AdminCard, AdminPage, DataTable, EmptyState } from '@/app/admin/_components/display';
import { Select } from '@/components/ui/form-controls';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';

async function UsersTable() {
  const supabase = await createClient();
  const [{ data: profiles, error }, currentUser] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, role, created_at').order('created_at', { ascending: false }),
    getCurrentUser(),
  ]);
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Users could not be loaded: {error.message}</p>;
  if (!profiles?.length) return <EmptyState>No user accounts have been registered yet.</EmptyState>;

  return (
    <DataTable headers={['Name / account', 'Phone', 'Role', 'Change role']}>
      {profiles.map((profile) => (
        <tr key={profile.id}>
          <td className="px-3 py-4"><p className="font-medium text-zinc-900">{profile.full_name || 'Name not provided'}</p><p className="mt-1 font-mono text-xs text-zinc-500">{profile.id}</p></td>
          <td className="px-3 py-4 text-zinc-600">{profile.phone || '—'}</td>
          <td className="px-3 py-4 capitalize text-zinc-600">{profile.role}</td>
          <td className="min-w-56 px-3 py-4">
            {currentUser?.id === profile.id ? <p className="text-xs text-zinc-500">Your own role cannot be changed here.</p> : (
              <ActionForm action={changeUserRoleAction} submitLabel="Save role" className="min-w-52">
                <input type="hidden" name="userId" value={profile.id} />
                <Select aria-label={`Role for ${profile.full_name}`} defaultValue={profile.role} name="role">
                  <option value="citizen">Citizen</option><option value="officer">Service officer</option><option value="admin">Admin</option>
                </Select>
              </ActionForm>
            )}
          </td>
        </tr>
      ))}
    </DataTable>
  );
}

export default function AdminUsersPage() {
  return <AdminPage title="Users and roles" description="Review registered accounts and assign citizen, officer or admin access."><AdminCard title="Registered accounts"><Suspense fallback={<p className="text-sm text-zinc-500">Loading users…</p>}><UsersTable /></Suspense></AdminCard></AdminPage>;
}
