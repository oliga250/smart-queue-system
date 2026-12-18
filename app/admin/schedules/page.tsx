import { Suspense } from 'react';
import { createClient } from '@/lib/supabase/server';
import { saveWorkingHoursAction, deleteWorkingHoursAction, saveHolidayAction, deleteHolidayAction, generateSlotsAction } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/action-form';
import { AdminCard, AdminPage, DataTable, EmptyState, relationValue } from '@/app/admin/_components/display';
import { Input, Label, Select } from '@/components/ui/form-controls';

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function ScheduleData() {
  const supabase = await createClient();
  const [{ data: services, error: serviceError }, { data: hours, error: hoursError }, { data: holidays, error: holidayError }] = await Promise.all([
    supabase.from('services').select('id, name').order('name'),
    supabase.from('working_hours').select('id, service_id, weekday, open_time, close_time, slot_minutes, capacity_per_slot, services(name)').order('weekday'),
    supabase.from('holidays').select('id, holiday_date, name').order('holiday_date'),
  ]);
  const problem = serviceError ?? hoursError ?? holidayError;
  if (problem) return <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">Schedule information could not be loaded: {problem.message}</p>;

  return (
    <div className="space-y-6">
      <AdminCard title="Set working hours">
        {!services?.length && <EmptyState>Add a service before setting its working hours.</EmptyState>}
        {!!services?.length && <ActionForm action={saveWorkingHoursAction} submitLabel="Add working hours" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div><Label htmlFor="hours-service">Service</Label><Select id="hours-service" name="serviceId" required defaultValue=""><option value="" disabled>Select service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
          <div><Label htmlFor="hours-weekday">Weekday</Label><Select id="hours-weekday" name="weekday" defaultValue="1">{weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}</Select></div>
          <div><Label htmlFor="hours-open">Open time</Label><Input id="hours-open" name="openTime" type="time" required defaultValue="08:00" /></div>
          <div><Label htmlFor="hours-close">Close time</Label><Input id="hours-close" name="closeTime" type="time" required defaultValue="17:00" /></div>
          <div><Label htmlFor="hours-slot">Slot length (minutes)</Label><Input id="hours-slot" name="slotMinutes" type="number" min={1} required defaultValue={30} /></div>
          <div><Label htmlFor="hours-capacity">Capacity per slot</Label><Input id="hours-capacity" name="capacity" type="number" min={1} required defaultValue={2} /></div>
        </ActionForm>}
        {!hours?.length ? <p className="mt-6"><EmptyState>No working hours have been configured.</EmptyState></p> : <div className="mt-6"><DataTable headers={['Service', 'Day', 'Open', 'Close', 'Slot / capacity', 'Actions']}>
          {hours.map((hour) => <tr key={hour.id}>
            <td className="px-3 py-3">{relationValue(hour.services, 'name')}</td>
            <td className="px-3 py-3">{weekdays[hour.weekday]}</td><td className="px-3 py-3">{hour.open_time.slice(0, 5)}</td><td className="px-3 py-3">{hour.close_time.slice(0, 5)}</td>
            <td className="px-3 py-3">{hour.slot_minutes} min / {hour.capacity_per_slot}</td>
            <td className="px-3 py-3"><ActionForm action={deleteWorkingHoursAction} submitLabel="Remove" variant="danger"><input type="hidden" name="id" value={hour.id} /></ActionForm></td>
          </tr>)}
        </DataTable></div>}
      </AdminCard>

      <AdminCard title="Public holidays">
        <ActionForm action={saveHolidayAction} submitLabel="Add holiday" className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="holiday-date">Date</Label><Input id="holiday-date" name="date" type="date" required /></div>
          <div><Label htmlFor="holiday-name">Name</Label><Input id="holiday-name" name="name" required /></div>
        </ActionForm>
        {!holidays?.length ? <p className="mt-5"><EmptyState>No holidays are recorded.</EmptyState></p> : <div className="mt-5"><DataTable headers={['Date', 'Holiday', 'Actions']}>
          {holidays.map((holiday) => <tr key={holiday.id}><td className="px-3 py-3">{holiday.holiday_date}</td><td className="px-3 py-3">{holiday.name}</td><td className="px-3 py-3"><ActionForm action={deleteHolidayAction} submitLabel="Remove" variant="danger"><input type="hidden" name="id" value={holiday.id} /></ActionForm></td></tr>)}
        </DataTable></div>}
      </AdminCard>

      <AdminCard title="Generate appointment slots">
        <p className="mb-4 text-sm leading-6 text-zinc-600">Slots are created from the selected service’s working hours and skip recorded holidays. Existing slots are left unchanged.</p>
        {!services?.length ? <EmptyState>Add a service before generating slots.</EmptyState> : <ActionForm action={generateSlotsAction} submitLabel="Generate slots" className="grid gap-3 sm:grid-cols-3">
          <div><Label htmlFor="slots-service">Service</Label><Select id="slots-service" name="serviceId" required defaultValue=""><option value="" disabled>Select service</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</Select></div>
          <div><Label htmlFor="slots-from">From</Label><Input id="slots-from" name="from" type="date" required /></div>
          <div><Label htmlFor="slots-to">To</Label><Input id="slots-to" name="to" type="date" required /></div>
        </ActionForm>}
      </AdminCard>
    </div>
  );
}

export default function AdminSchedulesPage() {
  return <AdminPage title="Schedules and appointment slots" description="Set opening times, holidays, slot lengths and daily capacity."><Suspense fallback={<p className="text-sm text-zinc-500">Loading schedules…</p>}><ScheduleData /></Suspense></AdminPage>;
}
