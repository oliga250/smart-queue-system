-- Allow each assigned officer (or admin) to open/pause only a counter
-- attached to one of their assigned services. Run after 001_init.sql.
create or replace function public.set_counter_open(p_counter_id uuid, p_is_open boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_service_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Please log in first';
  end if;

  select service_id into v_service_id
    from public.counters
   where id = p_counter_id;

  if not found then
    raise exception 'Counter not found';
  end if;

  if not public.is_admin() and not exists (
    select 1
      from public.officer_assignments
     where officer_id = auth.uid()
       and service_id = v_service_id
       and counter_id = p_counter_id
  ) then
    raise exception 'You are not assigned to this counter';
  end if;

  update public.counters
     set is_open = p_is_open
   where id = p_counter_id;
end;
$$;

revoke execute on function public.set_counter_open(uuid, boolean) from public, anon;
grant execute on function public.set_counter_open(uuid, boolean) to authenticated;

-- Also enforce the open state for calls made through call_next itself.
create or replace function public.require_open_counter_for_call()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'called' and new.counter_id is not null and not exists (
    select 1
      from public.counters
     where id = new.counter_id
       and is_open = true
  ) then
    raise exception 'Open the counter before calling the next visitor';
  end if;
  return new;
end;
$$;

create trigger queue_entries_require_open_counter
before update of status, counter_id on public.queue_entries
for each row execute function public.require_open_counter_for_call();

revoke execute on function public.require_open_counter_for_call() from public, anon, authenticated;
