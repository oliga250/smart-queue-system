-- Smart Appointment and Queue Management System
-- Phase 1: Initial schema, constraints, RLS, and seed data

-- PROFILES (users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text unique,
  role text not null default 'citizen', -- citizen, officer, admin
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- SERVICES
create table services (
  id serial primary key,
  name text not null unique,
  description text,
  active boolean not null default true
);

-- COUNTERS
create table counters (
  id serial primary key,
  name text not null unique,
  service_id integer references services(id),
  active boolean not null default true
);

-- OFFICER ASSIGNMENTS
create table officer_assignments (
  id serial primary key,
  officer_id uuid references profiles(id),
  counter_id integer references counters(id),
  service_id integer references services(id),
  assigned_at timestamptz default now(),
  unique(officer_id, counter_id, service_id)
);

-- WORKING HOURS
create table working_hours (
  id serial primary key,
  service_id integer references services(id),
  day_of_week int not null, -- 0=Sunday
  open_time time not null,
  close_time time not null
);

-- HOLIDAYS
create table holidays (
  id serial primary key,
  date date not null unique,
  description text
);

-- TIME SLOTS
create table time_slots (
  id serial primary key,
  service_id integer references services(id),
  date date not null,
  start_time time not null,
  end_time time not null,
  capacity int not null,
  unique(service_id, date, start_time)
);

-- APPOINTMENTS
create table appointments (
  id serial primary key,
  citizen_id uuid references profiles(id),
  service_id integer references services(id),
  slot_id integer references time_slots(id),
  status text not null default 'booked', -- booked, cancelled, completed, no-show
  booked_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(citizen_id, slot_id)
);

-- QUEUE ENTRIES
create table queue_entries (
  id serial primary key,
  appointment_id integer references appointments(id),
  service_id integer references services(id),
  queue_number int not null,
  date date not null,
  status text not null default 'waiting', -- waiting, serving, completed, skipped, no-show
  called_by uuid references profiles(id),
  called_at timestamptz,
  unique(service_id, date, queue_number)
);

-- NOTIFICATIONS
create table notifications (
  id serial primary key,
  user_id uuid references profiles(id),
  message text not null,
  type text not null, -- booking, called, etc
  read boolean not null default false,
  created_at timestamptz default now()
);

-- AUDIT LOGS
create table audit_logs (
  id serial primary key,
  user_id uuid references profiles(id),
  action text not null,
  details jsonb,
  created_at timestamptz default now()
);

-- CONSTRAINTS & INDEXES
create index on appointments (citizen_id);
create index on appointments (service_id);
create index on queue_entries (service_id, date);
create index on queue_entries (appointment_id);
create index on officer_assignments (officer_id);
create index on officer_assignments (counter_id);

-- BOOKING FUNCTION: Prevent double booking, over-capacity, past booking
create or replace function book_appointment(
  citizen uuid, service integer, slot integer
) returns integer as $$
declare
  slot_capacity int;
  booked_count int;
  slot_date date;
  slot_start time;
  slot_end time;
  new_id integer;
begin
  select date, start_time, end_time, capacity into slot_date, slot_start, slot_end, slot_capacity from time_slots where id = slot;
  if slot_date < current_date then
    raise exception 'Cannot book in the past';
  end if;
  select count(*) into booked_count from appointments where slot_id = slot and status = 'booked';
  if booked_count >= slot_capacity then
    raise exception 'Slot is full';
  end if;
  insert into appointments (citizen_id, service_id, slot_id) values (citizen, service, slot) returning id into new_id;
  return new_id;
end;
$$ language plpgsql;

-- CALL-NEXT FUNCTION: Get next waiting in queue for a service
create or replace function call_next(service integer, officer uuid) returns integer as $$
declare
  next_id integer;
begin
  select id into next_id from queue_entries where service_id = service and status = 'waiting' order by queue_number asc limit 1 for update skip locked;
  if next_id is null then
    return null;
  end if;
  update queue_entries set status = 'serving', called_by = officer, called_at = now() where id = next_id;
  return next_id;
end;
$$ language plpgsql;

-- RLS POLICIES
alter table profiles enable row level security;
create policy "Users can view/edit own profile" on profiles for select, update using (auth.uid() = id);
create policy "Admins can manage profiles" on profiles for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

alter table appointments enable row level security;
create policy "Citizens see own appointments" on appointments for select using (citizen_id = auth.uid());
create policy "Officers see assigned service" on appointments for select using (exists (select 1 from officer_assignments oa where oa.officer_id = auth.uid() and oa.service_id = appointments.service_id));
create policy "Admins can manage all appointments" on appointments for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

alter table queue_entries enable row level security;
create policy "Citizens see own queue" on queue_entries for select using (exists (select 1 from appointments a where a.id = appointment_id and a.citizen_id = auth.uid()));
create policy "Officers see assigned service queue" on queue_entries for select using (exists (select 1 from officer_assignments oa where oa.officer_id = auth.uid() and oa.service_id = queue_entries.service_id));
create policy "Admins can manage all queue entries" on queue_entries for all using (exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));

-- Add similar RLS for other tables as needed

-- SEED DATA
insert into services (name, description) values
  ('ID Card', 'National ID card services'),
  ('Passport', 'Passport application and renewal'),
  ('Driving License', 'Driving license services');

insert into counters (name, service_id) values
  ('Counter 1', 1),
  ('Counter 2', 2),
  ('Counter 3', 3);

insert into working_hours (service_id, day_of_week, open_time, close_time) values
  (1, 1, '08:00', '17:00'),
  (2, 1, '08:00', '17:00'),
  (3, 1, '08:00', '17:00');

insert into holidays (date, description) values
  ('2026-01-01', 'New Year''s Day'),
  ('2026-07-01', 'Independence Day');

-- End of migration
