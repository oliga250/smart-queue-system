import { Suspense } from 'react';
import { getCurrentUser } from '@/lib/auth';
import { ProfileForm } from '@/components/citizen/profile-form';
import { AdminCard, AdminPage } from '@/app/admin/_components/display';

async function ProfileContent() {
  const user = await getCurrentUser();
  if (!user) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Profile could not be loaded. Please sign in again.</p>;
  return <AdminCard title="Personal information"><p className="mb-5 text-sm text-zinc-600">Account email: {user.email ?? 'Not available'} · Role: Citizen</p><ProfileForm fullName={user.fullName} phone={user.phone ?? ''} /></AdminCard>;
}

export default function CitizenProfilePage() {
  return <AdminPage title="My profile" description="Keep your contact information up to date."><Suspense fallback={<p className="text-sm text-zinc-500">Loading your profile…</p>}><ProfileContent /></Suspense></AdminPage>;
}
