-- =====================================================================
-- Smart Appointment and Queue Management System - database setup
-- =====================================================================

-- ---------- ENUM TYPES ----------
create type public.user_role as enum ('citizen', 'officer', 'admin');
create type public.appointment_status as enum ('booked', 'checked_in', 'cancelled', 'completed', 'no_show');
create type public.queue_status as enum ('waiting', 'called', 'serving', 'completed', 'skipped', 'no_show', 'cancelled');
create type public.queue_source as enum ('appointment', 'walk_in');

-- ---------- TABLES ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'citizen',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper functions that only need the profiles table
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('officer', 'admin'));
$$;

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,                 -- ticket prefix, e.g. A -> A-001
  description text,
  duration_minutes integer not null default 15 check (duration_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.counters (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  name text not null,
  is_open boolean not null default false,
  created_at timestamptz not null default now(),
  unique (service_id, name)
);

create table public.officer_assignments (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  counter_id uuid references public.counters(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (officer_id, service_id)
);

create or replace function public.can_manage_service(p_service_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.officer_assignments
                 where officer_id = auth.uid() and service_id = p_service_id);
$$;

create table public.working_hours (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = Sunday
  open_time time not null,
  close_time time not null,
  slot_minutes integer not null default 30 check (slot_minutes > 0),
  capacity_per_slot integer not null default 2 check (capacity_per_slot > 0),
  check (close_time > open_time),
  unique (service_id, weekday)
);

create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  holiday_date date not null unique,
  name text not null
);

create table public.time_slots (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  slot_date date not null,
  start_time time not null,
  end_time time not null,
  capacity integer not null default 1 check (capacity > 0),
  booked_count integer not null default 0 check (booked_count >= 0),
  is_active boolean not null default true,
  check (end_time > start_time),
  check (booked_count <= capacity),
  unique (service_id, slot_date, start_time)
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  citizen_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  slot_id uuid not null references public.time_slots(id) on delete restrict,
  status public.appointment_status not null default 'booked',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A citizen cannot hold the same slot twice
create unique index appointments_one_active_per_slot
  on public.appointments (citizen_id, slot_id)
  where status in ('booked', 'checked_in');

create table public.queue_entries (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  queue_date date not null default ((now() at time zone 'Africa/Kigali')::date),
  queue_number integer not null,
  ticket text not null,
  source public.queue_source not null default 'walk_in',
  citizen_id uuid references public.profiles(id) on delete set null,
  appointment_id uuid unique references public.appointments(id) on delete set null,
  walk_in_name text,
  walk_in_phone text,
  status public.queue_status not null default 'waiting',
  counter_id uuid references public.counters(id) on delete set null,
  served_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  called_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  unique (service_id, queue_date, queue_number)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);

-- ---------- INDEXES ----------
create index idx_time_slots_service_date on public.time_slots (service_id, slot_date);
create index idx_appointments_citizen on public.appointments (citizen_id);
create index idx_appointments_service on public.appointments (service_id);
create index idx_queue_service_date_status on public.queue_entries (service_id, queue_date, status);
create index idx_queue_citizen on public.queue_entries (citizen_id);
create index idx_notifications_user on public.notifications (user_id, is_read);

-- ---------- TRIGGERS ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();

-- Every new auth user gets a profile, always as a citizen
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          new.raw_user_meta_data->>'phone');
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only an admin can change a role (SQL Editor / Table Editor are allowed too)
create or replace function public.guard_role_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only an admin can change roles';
    end if;
    insert into public.audit_logs (actor_id, action, entity, entity_id, details)
    values (auth.uid(), 'role_changed', 'profiles', new.id::text,
            jsonb_build_object('from', old.role, 'to', new.role));
  end if;
  return new;
end; $$;

create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_role_change();

-- ---------- BUSINESS FUNCTIONS ----------

-- Internal: create a queue ticket with a safe, unique number
create or replace function public.create_queue_entry(
  p_service_id uuid, p_citizen_id uuid, p_appointment_id uuid,
  p_name text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_date date := (now() at time zone 'Africa/Kigali')::date;
  v_num integer;
  v_code text;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_service_id::text || v_date::text));
  select coalesce(max(queue_number), 0) + 1 into v_num
    from public.queue_entries
   where service_id = p_service_id and queue_date = v_date;
  select code into v_code from public.services where id = p_service_id;

  insert into public.queue_entries
    (service_id, queue_date, queue_number, ticket, source,
     citizen_id, appointment_id, walk_in_name, walk_in_phone)
  values
    (p_service_id, v_date, v_num, v_code || '-' || lpad(v_num::text, 3, '0'),
     (case when p_appointment_id is null then 'walk_in' else 'appointment' end)::public.queue_source,
     p_citizen_id, p_appointment_id, p_name, p_phone)
  returning id into v_id;
  return v_id;
end; $$;

-- Citizen books a slot
create or replace function public.book_appointment(p_slot_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_slot public.time_slots%rowtype;
  v_id uuid;
  v_now timestamp := now() at time zone 'Africa/Kigali';
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;

  select * into v_slot from public.time_slots where id = p_slot_id for update;
  if not found or not v_slot.is_active then
    raise exception 'This time slot is not available';
  end if;
  if (v_slot.slot_date + v_slot.start_time) <= v_now then
    raise exception 'You cannot book a time in the past';
  end if;
  if v_slot.booked_count >= v_slot.capacity then
    raise exception 'This time slot is full';
  end if;
  if exists (select 1 from public.appointments
              where citizen_id = auth.uid() and slot_id = p_slot_id
                and status in ('booked', 'checked_in')) then
    raise exception 'You already booked this slot';
  end if;

  insert into public.appointments (citizen_id, service_id, slot_id)
  values (auth.uid(), v_slot.service_id, p_slot_id)
  returning id into v_id;

  update public.time_slots set booked_count = booked_count + 1 where id = p_slot_id;

  insert into public.notifications (user_id, title, message)
  values (auth.uid(), 'Appointment booked',
          'Your appointment on ' || v_slot.slot_date || ' at ' ||
          to_char(v_slot.start_time, 'HH24:MI') || ' is confirmed.');
  return v_id;
end; $$;

-- Citizen (or admin) cancels a booked appointment
create or replace function public.cancel_appointment(p_appointment_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_a public.appointments%rowtype;
begin
  select * into v_a from public.appointments where id = p_appointment_id for update;
  if not found then raise exception 'Appointment not found'; end if;
  if v_a.citizen_id <> auth.uid() and not public.is_admin() then
    raise exception 'Not allowed';
  end if;
  if v_a.status <> 'booked' then
    raise exception 'Only booked appointments can be cancelled';
  end if;

  update public.appointments set status = 'cancelled' where id = p_appointment_id;
  update public.time_slots set booked_count = greatest(booked_count - 1, 0)
   where id = v_a.slot_id;

  insert into public.notifications (user_id, title, message)
  values (v_a.citizen_id, 'Appointment cancelled', 'Your appointment has been cancelled.');
end; $$;

-- Citizen moves a booking to another slot (all or nothing)
create or replace function public.reschedule_appointment(p_appointment_id uuid, p_new_slot_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_a public.appointments%rowtype; v_new uuid;
begin
  select * into v_a from public.appointments where id = p_appointment_id for update;
  if not found or v_a.citizen_id <> auth.uid() then raise exception 'Not allowed'; end if;
  if v_a.status <> 'booked' then raise exception 'Only booked appointments can be rescheduled'; end if;
  perform public.cancel_appointment(p_appointment_id);
  v_new := public.book_appointment(p_new_slot_id);
  return v_new;
end; $$;

-- Citizen checks in on the day of the appointment and gets a queue ticket
create or replace function public.check_in(p_appointment_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_a public.appointments%rowtype;
  v_slot public.time_slots%rowtype;
  v_q uuid;
begin
  select * into v_a from public.appointments where id = p_appointment_id for update;
  if not found or v_a.citizen_id <> auth.uid() then raise exception 'Not allowed'; end if;
  if v_a.status <> 'booked' then raise exception 'This appointment cannot be checked in'; end if;

  select * into v_slot from public.time_slots where id = v_a.slot_id;
  if v_slot.slot_date <> (now() at time zone 'Africa/Kigali')::date then
    raise exception 'You can check in only on the day of your appointment';
  end if;

  v_q := public.create_queue_entry(v_a.service_id, v_a.citizen_id, v_a.id, null, null);
  update public.appointments set status = 'checked_in' where id = v_a.id;

  insert into public.notifications (user_id, title, message)
  values (v_a.citizen_id, 'Checked in', 'You are in the queue. Check your queue number.');
  return v_q;
end; $$;

-- Officer registers a walk-in visitor
create or replace function public.register_walk_in(p_service_id uuid, p_name text, p_phone text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_service(p_service_id) then raise exception 'Not allowed'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Visitor name is required'; end if;
  return public.create_queue_entry(p_service_id, null, null, trim(p_name), p_phone);
end; $$;

-- Officer calls the next waiting person (two officers can never get the same one)
create or replace function public.call_next(p_service_id uuid, p_counter_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_e public.queue_entries%rowtype;
begin
  if not public.can_manage_service(p_service_id) then raise exception 'Not allowed'; end if;

  select * into v_e from public.queue_entries
   where service_id = p_service_id
     and queue_date = (now() at time zone 'Africa/Kigali')::date
     and status = 'waiting'
   order by queue_number
   limit 1
   for update skip locked;

  if not found then return null; end if;

  update public.queue_entries
     set status = 'called', counter_id = p_counter_id,
         called_at = now(), served_by = auth.uid()
   where id = v_e.id;

  if v_e.citizen_id is not null then
    insert into public.notifications (user_id, title, message)
    values (v_e.citizen_id, 'It is your turn',
            'Ticket ' || v_e.ticket || ' is being called. Please go to the counter.');
  end if;
  return v_e.id;
end; $$;

-- Officer updates a queue entry: serving, completed, skipped, no_show, cancelled
create or replace function public.update_queue_status(p_entry_id uuid, p_status public.queue_status)
returns void language plpgsql security definer set search_path = '' as $$
declare v_e public.queue_entries%rowtype;
begin
  select * into v_e from public.queue_entries where id = p_entry_id for update;
  if not found then raise exception 'Queue entry not found'; end if;
  if not public.can_manage_service(v_e.service_id) then raise exception 'Not allowed'; end if;

  if not (
       (v_e.status = 'called'  and p_status in ('serving', 'skipped', 'no_show'))
    or (v_e.status = 'serving' and p_status = 'completed')
    or (v_e.status = 'waiting' and p_status = 'cancelled')
  ) then
    raise exception 'Cannot change status from % to %', v_e.status, p_status;
  end if;

  update public.queue_entries
     set status = p_status,
         started_at = case when p_status = 'serving' then now() else started_at end,
         completed_at = case when p_status in ('completed', 'skipped', 'no_show', 'cancelled')
                             then now() else completed_at end
   where id = p_entry_id;

  if v_e.appointment_id is not null then
    if p_status = 'completed' then
      update public.appointments set status = 'completed' where id = v_e.appointment_id;
    elsif p_status = 'no_show' then
      update public.appointments set status = 'no_show' where id = v_e.appointment_id;
    end if;
  end if;
end; $$;

-- How many people are ahead of this ticket
create or replace function public.queue_position(p_entry_id uuid)
returns integer language plpgsql stable security definer set search_path = '' as $$
declare v_e public.queue_entries%rowtype;
begin
  select * into v_e from public.queue_entries where id = p_entry_id;
  if not found then raise exception 'Queue entry not found'; end if;
  if v_e.citizen_id is distinct from auth.uid() and not public.can_manage_service(v_e.service_id) then
    raise exception 'Not allowed';
  end if;
  if v_e.status <> 'waiting' then return 0; end if;
  return (select count(*) from public.queue_entries
           where service_id = v_e.service_id and queue_date = v_e.queue_date
             and status = 'waiting' and queue_number < v_e.queue_number)::integer;
end; $$;

-- Public information board: people waiting and ticket being served
create or replace function public.service_queue_status(p_service_id uuid)
returns table (waiting_count integer, now_serving text)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::integer from public.queue_entries
      where service_id = p_service_id
        and queue_date = (now() at time zone 'Africa/Kigali')::date
        and status = 'waiting'),
    (select ticket from public.queue_entries
      where service_id = p_service_id
        and queue_date = (now() at time zone 'Africa/Kigali')::date
        and status in ('called', 'serving')
      order by called_at desc limit 1);
$$;

-- Admin creates time slots from working hours, skipping holidays
create or replace function public.generate_slots(p_service_id uuid, p_from date, p_to date)
returns void language plpgsql security definer set search_path = '' as $$
declare d date; wh record;
begin
  if not public.is_admin() then raise exception 'Only an admin can generate slots'; end if;
  if p_to < p_from then raise exception 'End date must be after start date'; end if;

  for d in select g::date from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') g loop
    continue when exists (select 1 from public.holidays where holiday_date = d);
    for wh in select * from public.working_hours
               where service_id = p_service_id and weekday = extract(dow from d)::integer loop
      insert into public.time_slots (service_id, slot_date, start_time, end_time, capacity)
      select p_service_id, d, g::time,
             (g + make_interval(mins => wh.slot_minutes))::time, wh.capacity_per_slot
        from generate_series(d::timestamp + wh.open_time,
                             d::timestamp + wh.close_time - make_interval(mins => wh.slot_minutes),
                             make_interval(mins => wh.slot_minutes)) g
      on conflict (service_id, slot_date, start_time) do nothing;
    end loop;
  end loop;

  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'slots_generated', 'services', p_service_id::text,
          jsonb_build_object('from', p_from, 'to', p_to));
end; $$;

-- ---------- FUNCTION PERMISSIONS ----------
revoke execute on function public.create_queue_entry(uuid, uuid, uuid, text, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_role_change() from public, anon, authenticated;
revoke execute on function public.book_appointment(uuid) from public, anon;
revoke execute on function public.cancel_appointment(uuid) from public, anon;
revoke execute on function public.reschedule_appointment(uuid, uuid) from public, anon;
revoke execute on function public.check_in(uuid) from public, anon;
revoke execute on function public.register_walk_in(uuid, text, text) from public, anon;
revoke execute on function public.call_next(uuid, uuid) from public, anon;
revoke execute on function public.update_queue_status(uuid, public.queue_status) from public, anon;
revoke execute on function public.queue_position(uuid) from public, anon;
revoke execute on function public.generate_slots(uuid, date, date) from public, anon;

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles            enable row level security;
alter table public.services            enable row level security;
alter table public.counters            enable row level security;
alter table public.officer_assignments enable row level security;
alter table public.working_hours       enable row level security;
alter table public.holidays            enable row level security;
alter table public.time_slots          enable row level security;
alter table public.appointments        enable row level security;
alter table public.queue_entries       enable row level security;
alter table public.notifications       enable row level security;
alter table public.audit_logs          enable row level security;

-- profiles (role changes are blocked by the trigger above)
create policy "View own profile or staff view all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_staff());
create policy "Update own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "Admin updates any profile" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- services: active services are public, admin manages all
create policy "Anyone views active services" on public.services
  for select to anon, authenticated using (is_active = true);
create policy "Admin views all services" on public.services
  for select to authenticated using (public.is_admin());
create policy "Admin inserts services" on public.services
  for insert to authenticated with check (public.is_admin());
create policy "Admin updates services" on public.services
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admin deletes services" on public.services
  for delete to authenticated using (public.is_admin());

-- counters
create policy "Signed-in users view counters" on public.counters
  for select to authenticated using (true);
create policy "Admin manages counters" on public.counters
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- officer_assignments
create policy "Officer views own assignments" on public.officer_assignments
  for select to authenticated using (officer_id = auth.uid() or public.is_admin());
create policy "Admin manages assignments" on public.officer_assignments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- working_hours, holidays, time_slots
create policy "Signed-in users view working hours" on public.working_hours
  for select to authenticated using (true);
create policy "Admin manages working hours" on public.working_hours
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Signed-in users view holidays" on public.holidays
  for select to authenticated using (true);
create policy "Admin manages holidays" on public.holidays
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Signed-in users view slots" on public.time_slots
  for select to authenticated using (true);
create policy "Admin manages slots" on public.time_slots
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- appointments and queue: changes happen only through the functions above
create policy "View own or managed appointments" on public.appointments
  for select to authenticated
  using (citizen_id = auth.uid() or public.can_manage_service(service_id));

create policy "View own or managed queue entries" on public.queue_entries
  for select to authenticated
  using (citizen_id = auth.uid() or public.can_manage_service(service_id));

-- notifications: users read their own and may only change is_read
create policy "View own notifications" on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy "Update own notifications" on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on public.notifications from authenticated;
grant update (is_read) on public.notifications to authenticated;

-- audit logs: admin reads only
create policy "Admin views audit logs" on public.audit_logs
  for select to authenticated using (public.is_admin());

-- ---------- REALTIME ----------
alter publication supabase_realtime add table public.queue_entries;
alter publication supabase_realtime add table public.notifications;

-- ---------- SEED DATA ----------
insert into public.services (name, code, description, duration_minutes) values
  ('Civil Registration', 'A', 'Birth, marriage and death certificates', 20),
  ('National ID Services', 'B', 'New ID applications and corrections', 15),
  ('Land Services', 'C', 'Land title and transfer inquiries', 30)
on conflict (code) do nothing;

insert into public.counters (service_id, name)
select s.id, c.name
  from public.services s
 cross join (values ('Counter 1'), ('Counter 2')) as c(name)
on conflict (service_id, name) do nothing;

insert into public.working_hours (service_id, weekday, open_time, close_time, slot_minutes, capacity_per_slot)
select s.id, d, time '08:00', time '17:00', 30, 2
  from public.services s
 cross join generate_series(1, 5) as d
on conflict (service_id, weekday) do nothing;

-- Fixed-date public holidays: check these against the official calendar
insert into public.holidays (holiday_date, name) values
  ('2026-12-25', 'Christmas Day'),
  ('2026-12-26', 'Boxing Day'),
  ('2027-01-01', 'New Year''s Day'),
  ('2027-02-01', 'National Heroes Day'),
  ('2027-04-07', 'Genocide against the Tutsi Memorial Day'),
  ('2027-05-01', 'Labour Day'),
  ('2027-07-01', 'Independence Day'),
  ('2027-07-04', 'Liberation Day'),
  ('2027-08-15', 'Assumption Day'),
  ('2027-12-25', 'Christmas Day'),
  ('2027-12-26', 'Boxing Day')
on conflict (holiday_date) do nothing;