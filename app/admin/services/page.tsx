import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { saveServiceAction, setServiceActiveAction, saveCounterAction, deleteCounterAction, saveAssignmentAction, deleteAssignmentAction } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/action-form';
import { AdminCard, AdminPage, DataTable, EmptyState, relationValue } from '@/app/admin/_components/display';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';

async function ServicesAdmin() {
  const supabase = await createClient();
  const { data: services, error } = await supabase.from('services').select('id, name, code, description, duration_minutes, is_active').order('name');
  if (error) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Services could not be loaded: {error.message}</p>;

  return (
    <div className="space-y-6">
      <AdminCard title="Add a service">
        <ActionForm action={saveServiceAction} submitLabel="Add service" className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="new-service-name">Name</Label><Input id="new-service-name" name="name" required /></div>
          <div><Label htmlFor="new-service-code">Code</Label><Input id="new-service-code" name="code" maxLength={6} required /></div>
          <div><Label htmlFor="new-service-duration">Estimated minutes</Label><Input id="new-service-duration" min={1} name="duration" required type="number" defaultValue={15} /></div>
          <div className="sm:col-span-2"><Label htmlFor="new-service-description">Description</Label><Textarea id="new-service-description" name="description" /></div>
        </ActionForm>
      </AdminCard>

      <AdminCard title="Services">
        {!services?.length ? <EmptyState>No services are set up yet.</EmptyState> : <div className="space-y-6">{services.map((service) => (
          <div key={service.id} className="rounded-xl border border-zinc-200 p-4">
            <ActionForm action={saveServiceAction} submitLabel="Save service" className="grid gap-3 md:grid-cols-2">
              <input type="hidden" name="id" value={service.id} />
              <div><Label htmlFor={`name-${service.id}`}>Name</Label><Input id={`name-${service.id}`} name="name" defaultValue={service.name} required /></div>
              <div><Label htmlFor={`code-${service.id}`}>Code</Label><Input id={`code-${service.id}`} name="code" defaultValue={service.code} maxLength={6} required /></div>
              <div><Label htmlFor={`duration-${service.id}`}>Estimated minutes</Label><Input id={`duration-${service.id}`} name="duration" type="number" min={1} defaultValue={service.duration_minutes} required /></div>
              <div className="md:col-span-2"><Label htmlFor={`description-${service.id}`}>Description</Label><Textarea id={`description-${service.id}`} name="description" defaultValue={service.description ?? ''} /></div>
            </ActionForm>
            <ActionForm action={setServiceActiveAction} submitLabel={service.is_active ? 'Deactivate service' : 'Activate service'} variant={service.is_active ? 'secondary' : 'primary'} className="mt-3">
              <input type="hidden" name="id" value={service.id} /><input type="hidden" name="is_active" value={service.is_active ? 'off' : 'on'} />
            </ActionForm>
          </div>
        ))}</div>}
      </AdminCard>
    </div>
  );
}

async function CountersAdmin() {
  const supabase = await createClient();
  const [{ data: counters, error }, { data: services, error: serviceError }] = await Promise.all([
    supabase.from('counters').select('id, name, service_id, is_open, services(name)').order('name'),
    supabase.from('services').select('id, name').order('name'),
  ]);
  if (error || serviceError) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Counters could not be loaded: {(error ?? serviceError)?.message}</p>;

  return (
    <div className="space-y-5">
      <ActionForm action={saveCounterAction} submitLabel="Add counter" className="grid gap-3 sm:grid-cols-2">
        <div><Label htmlFor="counter-name">Counter name</Label><Input id="counter-name" name="name" required /></div>
        <div><Label htmlFor="counter-service">Service</Label><Select id="counter-service" name="serviceId" required defaultValue=""><option value="" disabled>Select service</option>{services?.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
        <label className="flex items-center gap-2 text-sm text-zinc-700"><input name="isOpen" type="checkbox" /> Open for service</label>
      </ActionForm>
      {!counters?.length ? <EmptyState>No counters are set up.</EmptyState> : <DataTable headers={['Counter', 'Service', 'Open', 'Actions']}>
        {counters.map((counter) => <tr key={counter.id}>
          <td className="px-3 py-3"><ActionForm action={saveCounterAction} submitLabel="Save" className="min-w-44"><input type="hidden" name="id" value={counter.id} /><input type="hidden" name="serviceId" value={counter.service_id} /><Input aria-label="Counter name" name="name" defaultValue={counter.name} required /><label className="flex items-center gap-2 text-xs text-zinc-600"><input defaultChecked={counter.is_open} name="isOpen" type="checkbox" />Open</label></ActionForm></td>
          <td className="px-3 py-3 text-zinc-600">{relationValue(counter.services, 'name')}</td>
          <td className="px-3 py-3 text-zinc-600">{counter.is_open ? 'Open' : 'Paused'}</td>
          <td className="px-3 py-3"><ActionForm action={deleteCounterAction} submitLabel="Remove" variant="danger"><input type="hidden" name="id" value={counter.id} /></ActionForm></td>
        </tr>)}
      </DataTable>}
    </div>
  );
}

async function AssignmentsAdmin() {
  const supabase = await createClient();
  const [{ data: assignments, error }, { data: officers, error: officersError }, { data: services, error: servicesError }, { data: counters, error: countersError }] = await Promise.all([
    supabase.from('officer_assignments').select('id, officer_id, service_id, counter_id, profiles(full_name), services(name), counters(name)').order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, full_name').eq('role', 'officer').order('full_name'),
    supabase.from('services').select('id, name').order('name'),
    supabase.from('counters').select('id, name, service_id').order('name'),
  ]);
  const errorMessage = error ?? officersError ?? servicesError ?? countersError;
  if (errorMessage) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Assignments could not be loaded: {errorMessage.message}</p>;

  return (
    <div className="space-y-5">
      {!officers?.length && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">There are no accounts with the officer role yet. Assign an officer role in Users first.</p>}
      <ActionForm action={saveAssignmentAction} submitLabel="Assign officer" className="grid gap-3 sm:grid-cols-3">
        <div><Label htmlFor="assignment-officer">Officer</Label><Select id="assignment-officer" name="officerId" required defaultValue=""><option value="" disabled>Select officer</option>{officers?.map((officer) => <option key={officer.id} value={officer.id}>{officer.full_name || officer.id}</option>)}</Select></div>
        <div><Label htmlFor="assignment-service">Service</Label><Select id="assignment-service" name="serviceId" required defaultValue=""><option value="" disabled>Select service</option>{services?.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
        <div><Label htmlFor="assignment-counter">Counter (optional)</Label><Select id="assignment-counter" name="counterId" defaultValue=""><option value="">No counter assigned</option>{counters?.map((counter) => <option key={counter.id} value={counter.id}>{counter.name}</option>)}</Select></div>
      </ActionForm>
      {!assignments?.length ? <EmptyState>No officer assignments have been made.</EmptyState> : <DataTable headers={['Officer', 'Service', 'Counter', 'Actions']}>
        {assignments.map((assignment) => <tr key={assignment.id}>
          <td className="px-3 py-3 text-zinc-700">{relationValue(assignment.profiles, 'full_name')}</td>
          <td className="px-3 py-3 text-zinc-700">{relationValue(assignment.services, 'name')}</td>
          <td className="px-3 py-3 text-zinc-700">{relationValue(assignment.counters, 'name')}</td>
          <td className="px-3 py-3"><ActionForm action={deleteAssignmentAction} submitLabel="Remove" variant="danger"><input type="hidden" name="id" value={assignment.id} /></ActionForm></td>
        </tr>)}
      </DataTable>}
    </div>
  );
}

export default function AdminServicesPage() {
  return <AdminPage title="Services, counters and assignments" description="Configure public services, service counters, and which officers can manage each service."><div className="space-y-6"><Suspense fallback={<p className="text-sm text-zinc-500">Loading services…</p>}><ServicesAdmin /></Suspense><AdminCard title="Counters"><Suspense fallback={<p className="text-sm text-zinc-500">Loading counters…</p>}><CountersAdmin /></Suspense></AdminCard><AdminCard title="Officer assignments"><Suspense fallback={<p className="text-sm text-zinc-500">Loading assignments…</p>}><AssignmentsAdmin /></Suspense></AdminCard></div></AdminPage>;
}
