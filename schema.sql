create table if not exists public.ppe_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  equipment_type text not null default 'epi' check (equipment_type in ('epi', 'epc')),
  category text,
  size text,
  ca_number text,
  current_stock integer not null default 0 check (current_stock >= 0),
  minimum_stock integer not null default 0 check (minimum_stock >= 0),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.ppe_items
  add column if not exists equipment_type text not null default 'epi'
  check (equipment_type in ('epi', 'epc'));

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  employee_number text unique,
  position text,
  department text,
  admission_date date,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.ppe_items (id),
  movement_type text not null check (movement_type in ('entry', 'exit')),
  quantity integer not null check (quantity > 0),
  employee_name text,
  notes text,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

alter table public.stock_movements
  add column if not exists employee_id uuid references public.employees (id);

create table if not exists public.vacations (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id),
  start_date date not null,
  end_date date not null,
  status text not null default 'planned'
    check (status in ('planned', 'approved', 'taken', 'cancelled')),
  notes text,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  constraint vacations_valid_dates check (end_date >= start_date)
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  plate text not null unique check (length(trim(plate)) > 0),
  make text,
  model text not null check (length(trim(model)) > 0),
  model_year integer check (model_year between 1950 and 2100),
  current_odometer integer not null default 0 check (current_odometer >= 0),
  status text not null default 'active'
    check (status in ('active', 'maintenance', 'inactive')),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.fuelings (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id),
  fueled_at timestamptz not null default now(),
  odometer integer not null check (odometer >= 0),
  fuel_type text not null
    check (fuel_type in ('diesel', 'gasoline', 'ethanol', 'other')),
  liters numeric(10, 2) not null check (liters > 0),
  unit_price numeric(10, 3) not null check (unit_price >= 0),
  total_cost numeric(12, 2) generated always as (round(liters * unit_price, 2)) stored,
  station text,
  notes text,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists stock_movements_created_at_idx
  on public.stock_movements (created_at desc);
create index if not exists stock_movements_item_id_idx
  on public.stock_movements (item_id);
create index if not exists stock_movements_employee_id_idx
  on public.stock_movements (employee_id);
create index if not exists vacations_employee_start_idx
  on public.vacations (employee_id, start_date);
create index if not exists fuelings_vehicle_date_idx
  on public.fuelings (vehicle_id, fueled_at desc);

alter table public.ppe_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.employees enable row level security;
alter table public.vacations enable row level security;
alter table public.vehicles enable row level security;
alter table public.fuelings enable row level security;

drop policy if exists "Authenticated users can view PPE items" on public.ppe_items;
create policy "Authenticated users can view PPE items"
  on public.ppe_items for select to authenticated using (true);

drop policy if exists "Authenticated users can add PPE items" on public.ppe_items;

drop policy if exists "Authenticated users can edit PPE details" on public.ppe_items;
create policy "Authenticated users can edit PPE details"
  on public.ppe_items for update to authenticated
  using (true) with check (true);

drop policy if exists "Authenticated users can view stock movements" on public.stock_movements;
create policy "Authenticated users can view stock movements"
  on public.stock_movements for select to authenticated using (true);

drop policy if exists "Authenticated users can view employees" on public.employees;
create policy "Authenticated users can view employees"
  on public.employees for select to authenticated using (true);
drop policy if exists "Authenticated users can add employees" on public.employees;
create policy "Authenticated users can add employees"
  on public.employees for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "Authenticated users can edit employees" on public.employees;
create policy "Authenticated users can edit employees"
  on public.employees for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can view vacations" on public.vacations;
create policy "Authenticated users can view vacations"
  on public.vacations for select to authenticated using (true);
drop policy if exists "Authenticated users can add vacations" on public.vacations;
create policy "Authenticated users can add vacations"
  on public.vacations for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "Authenticated users can edit vacations" on public.vacations;
create policy "Authenticated users can edit vacations"
  on public.vacations for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can view vehicles" on public.vehicles;
create policy "Authenticated users can view vehicles"
  on public.vehicles for select to authenticated using (true);
drop policy if exists "Authenticated users can add vehicles" on public.vehicles;
create policy "Authenticated users can add vehicles"
  on public.vehicles for insert to authenticated
  with check (created_by = (select auth.uid()));
drop policy if exists "Authenticated users can edit vehicles" on public.vehicles;
create policy "Authenticated users can edit vehicles"
  on public.vehicles for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can view fuelings" on public.fuelings;
create policy "Authenticated users can view fuelings"
  on public.fuelings for select to authenticated using (true);

revoke all on public.ppe_items from anon, authenticated;
grant select on public.ppe_items to authenticated;
grant update (name, equipment_type, category, size, ca_number, minimum_stock)
  on public.ppe_items to authenticated;

revoke all on public.stock_movements from anon, authenticated;
grant select on public.stock_movements to authenticated;

revoke all on public.employees, public.vacations, public.vehicles, public.fuelings
  from anon, authenticated;
grant select, insert on public.employees to authenticated;
grant update (full_name, employee_number, position, department, admission_date, status)
  on public.employees to authenticated;
grant select, insert on public.vacations to authenticated;
grant update (employee_id, start_date, end_date, status, notes)
  on public.vacations to authenticated;
grant select, insert on public.vehicles to authenticated;
grant update (plate, make, model, model_year, status)
  on public.vehicles to authenticated;
grant select on public.fuelings to authenticated;

drop function if exists public.record_ppe_movement(uuid, text, integer, text, text);

create or replace function public.record_ppe_movement(
  p_item_id uuid,
  p_movement_type text,
  p_quantity integer,
  p_employee_id uuid default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stock integer;
  v_movement_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_movement_type is null
    or p_movement_type not in ('entry', 'exit')
    or p_quantity is null
    or p_quantity <= 0 then
    raise exception 'invalid_movement';
  end if;

  if p_movement_type = 'exit' and p_employee_id is null then
    raise exception 'employee_required';
  end if;

  select current_stock into v_stock
  from public.ppe_items
  where id = p_item_id
  for update;

  if not found then
    raise exception 'item_not_found';
  end if;

  if p_movement_type = 'exit' and v_stock < p_quantity then
    raise exception 'insufficient_stock';
  end if;

  if p_employee_id is not null and not exists (
    select 1 from public.employees where id = p_employee_id and status = 'active'
  ) then
    raise exception 'employee_not_active';
  end if;

  update public.ppe_items
  set current_stock = case
    when p_movement_type = 'entry' then current_stock + p_quantity
    else current_stock - p_quantity
  end
  where id = p_item_id;

  insert into public.stock_movements (
    item_id, movement_type, quantity, employee_id, notes, created_by
  ) values (
    p_item_id, p_movement_type, p_quantity, p_employee_id,
    nullif(trim(p_notes), ''),
    (select auth.uid())
  )
  returning id into v_movement_id;

  return v_movement_id;
end;
$$;

revoke all on function public.record_ppe_movement(uuid, text, integer, uuid, text) from public, anon;
grant execute on function public.record_ppe_movement(uuid, text, integer, uuid, text) to authenticated;

create or replace function public.create_ppe_item(
  p_name text,
  p_equipment_type text,
  p_category text,
  p_size text,
  p_ca_number text,
  p_minimum_stock integer,
  p_initial_stock integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_name is null or length(trim(p_name)) = 0 then
    raise exception 'invalid_item_name';
  end if;

  if p_equipment_type is null or p_equipment_type not in ('epi', 'epc') then
    raise exception 'invalid_equipment_type';
  end if;

  if p_minimum_stock is null or p_minimum_stock < 0
    or p_initial_stock is null or p_initial_stock < 0 then
    raise exception 'invalid_stock_quantity';
  end if;

  insert into public.ppe_items (
    name, equipment_type, category, size, ca_number, minimum_stock, created_by
  ) values (
    trim(p_name), p_equipment_type, nullif(trim(p_category), ''), nullif(trim(p_size), ''),
    nullif(trim(p_ca_number), ''), p_minimum_stock, (select auth.uid())
  )
  returning id into v_item_id;

  if p_initial_stock > 0 then
    perform public.record_ppe_movement(
      v_item_id, 'entry', p_initial_stock, null, 'Saldo inicial'
    );
  end if;

  return v_item_id;
end;
$$;

drop function if exists public.create_ppe_item(text, text, text, text, integer, integer);
revoke all on function public.create_ppe_item(text, text, text, text, text, integer, integer) from public, anon;
grant execute on function public.create_ppe_item(text, text, text, text, text, integer, integer) to authenticated;

create or replace function public.create_vehicle(
  p_plate text,
  p_make text,
  p_model text,
  p_model_year integer,
  p_initial_odometer integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vehicle_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_plate is null or length(trim(p_plate)) = 0
    or p_model is null or length(trim(p_model)) = 0 then
    raise exception 'invalid_vehicle';
  end if;

  if p_initial_odometer is null or p_initial_odometer < 0 then
    raise exception 'invalid_odometer';
  end if;

  insert into public.vehicles (
    plate, make, model, model_year, current_odometer, created_by
  ) values (
    upper(trim(p_plate)), nullif(trim(p_make), ''), trim(p_model),
    p_model_year, p_initial_odometer, (select auth.uid())
  )
  returning id into v_vehicle_id;

  return v_vehicle_id;
end;
$$;

revoke all on function public.create_vehicle(text, text, text, integer, integer) from public, anon;
grant execute on function public.create_vehicle(text, text, text, integer, integer) to authenticated;

create or replace function public.record_vehicle_fueling(
  p_vehicle_id uuid,
  p_fueled_at timestamptz,
  p_odometer integer,
  p_fuel_type text,
  p_liters numeric,
  p_unit_price numeric,
  p_station text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_odometer integer;
  v_fueling_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_fuel_type is null
    or p_fuel_type not in ('diesel', 'gasoline', 'ethanol', 'other')
    or p_liters is null or p_liters <= 0
    or p_unit_price is null or p_unit_price < 0
    or p_odometer is null or p_odometer < 0
    or p_fueled_at is null then
    raise exception 'invalid_fueling';
  end if;

  select current_odometer into v_odometer
  from public.vehicles
  where id = p_vehicle_id and status = 'active'
  for update;

  if not found then
    raise exception 'vehicle_not_active';
  end if;

  if p_odometer < v_odometer then
    raise exception 'odometer_must_not_decrease';
  end if;

  update public.vehicles
  set current_odometer = p_odometer
  where id = p_vehicle_id;

  insert into public.fuelings (
    vehicle_id, fueled_at, odometer, fuel_type, liters, unit_price,
    station, notes, created_by
  ) values (
    p_vehicle_id, p_fueled_at, p_odometer, p_fuel_type, p_liters,
    p_unit_price, nullif(trim(p_station), ''), nullif(trim(p_notes), ''),
    (select auth.uid())
  )
  returning id into v_fueling_id;

  return v_fueling_id;
end;
$$;

revoke all on function public.record_vehicle_fueling(uuid, timestamptz, integer, text, numeric, numeric, text, text)
  from public, anon;
grant execute on function public.record_vehicle_fueling(uuid, timestamptz, integer, text, numeric, numeric, text, text)
  to authenticated;

create table if not exists public.supply_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  category text,
  unit text not null default 'un' check (length(trim(unit)) > 0),
  current_stock numeric(12, 3) not null default 0 check (current_stock >= 0),
  minimum_stock numeric(12, 3) not null default 0 check (minimum_stock >= 0),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table if not exists public.supply_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.supply_items (id),
  movement_type text not null check (movement_type in ('entry', 'exit')),
  quantity numeric(12, 3) not null check (quantity > 0),
  notes text,
  created_by uuid not null references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists supply_movements_created_at_idx
  on public.supply_movements (created_at desc);
create index if not exists supply_movements_item_id_idx
  on public.supply_movements (item_id);

alter table public.supply_items enable row level security;
alter table public.supply_movements enable row level security;

drop policy if exists "Authenticated users can view supply items" on public.supply_items;
create policy "Authenticated users can view supply items"
  on public.supply_items for select to authenticated using (true);
drop policy if exists "Authenticated users can edit supply item details" on public.supply_items;
create policy "Authenticated users can edit supply item details"
  on public.supply_items for update to authenticated using (true) with check (true);

drop policy if exists "Authenticated users can view supply movements" on public.supply_movements;
create policy "Authenticated users can view supply movements"
  on public.supply_movements for select to authenticated using (true);

revoke all on public.supply_items, public.supply_movements from anon, authenticated;
grant select on public.supply_items to authenticated;
grant update (name, category, unit, minimum_stock) on public.supply_items to authenticated;
grant select on public.supply_movements to authenticated;

create or replace function public.record_supply_movement(
  p_item_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stock numeric(12, 3);
  v_movement_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_movement_type is null
    or p_movement_type not in ('entry', 'exit')
    or p_quantity is null
    or p_quantity <= 0
    or p_quantity <> round(p_quantity, 3) then
    raise exception 'invalid_movement';
  end if;

  select current_stock into v_stock
  from public.supply_items
  where id = p_item_id
  for update;

  if not found then
    raise exception 'item_not_found';
  end if;

  if p_movement_type = 'exit' and v_stock < p_quantity then
    raise exception 'insufficient_stock';
  end if;

  update public.supply_items
  set current_stock = case
    when p_movement_type = 'entry' then current_stock + p_quantity
    else current_stock - p_quantity
  end
  where id = p_item_id;

  insert into public.supply_movements (
    item_id, movement_type, quantity, notes, created_by
  ) values (
    p_item_id, p_movement_type, p_quantity, nullif(trim(p_notes), ''),
    (select auth.uid())
  )
  returning id into v_movement_id;

  return v_movement_id;
end;
$$;

revoke all on function public.record_supply_movement(uuid, text, numeric, text) from public, anon;
grant execute on function public.record_supply_movement(uuid, text, numeric, text) to authenticated;

create or replace function public.create_supply_item(
  p_name text,
  p_category text,
  p_unit text,
  p_minimum_stock numeric,
  p_initial_stock numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_name is null or length(trim(p_name)) = 0
    or p_unit is null or length(trim(p_unit)) = 0 then
    raise exception 'invalid_item';
  end if;

  if p_minimum_stock is null or p_minimum_stock < 0
    or p_initial_stock is null or p_initial_stock < 0
    or p_minimum_stock <> round(p_minimum_stock, 3)
    or p_initial_stock <> round(p_initial_stock, 3) then
    raise exception 'invalid_stock_quantity';
  end if;

  insert into public.supply_items (
    name, category, unit, minimum_stock, created_by
  ) values (
    trim(p_name), nullif(trim(p_category), ''), trim(p_unit),
    p_minimum_stock, (select auth.uid())
  )
  returning id into v_item_id;

  if p_initial_stock > 0 then
    perform public.record_supply_movement(
      v_item_id, 'entry', p_initial_stock, 'Saldo inicial'
    );
  end if;

  return v_item_id;
end;
$$;

revoke all on function public.create_supply_item(text, text, text, numeric, numeric) from public, anon;
grant execute on function public.create_supply_item(text, text, text, numeric, numeric) to authenticated;

create table if not exists public.time_punches (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id),
  punch_type text not null check (punch_type in ('clock_in', 'break_start', 'break_end', 'clock_out')),
  punched_at timestamptz not null default now(),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create index if not exists time_punches_employee_date_idx
  on public.time_punches (employee_id, punched_at desc, id desc);
create index if not exists time_punches_punched_at_idx
  on public.time_punches (punched_at desc);

alter table public.time_punches enable row level security;

drop policy if exists "Authenticated users can view time punches" on public.time_punches;
create policy "Authenticated users can view time punches"
  on public.time_punches for select to authenticated using (true);

revoke all on public.time_punches from anon, authenticated;
grant select on public.time_punches to authenticated;

create or replace function public.record_time_punch(
  p_employee_id uuid,
  p_punch_type text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_employee_id uuid;
  v_last_type text;
  v_punch_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  if p_punch_type is null
    or p_punch_type not in ('clock_in', 'break_start', 'break_end', 'clock_out') then
    raise exception 'invalid_time_punch';
  end if;

  select id into v_employee_id
  from public.employees
  where id = p_employee_id and status = 'active'
  for update;

  if not found then
    raise exception 'employee_not_active';
  end if;

  select punch_type into v_last_type
  from public.time_punches
  where employee_id = p_employee_id
  order by punched_at desc, id desc
  limit 1;

  if p_punch_type = 'clock_in' then
    if v_last_type is not null and v_last_type <> 'clock_out' then
      raise exception 'invalid_time_punch';
    end if;
  elsif p_punch_type = 'break_start' then
    if v_last_type is null or v_last_type not in ('clock_in', 'break_end') then
      raise exception 'invalid_time_punch';
    end if;
  elsif p_punch_type = 'break_end' then
    if v_last_type is distinct from 'break_start' then
      raise exception 'invalid_time_punch';
    end if;
  elsif p_punch_type = 'clock_out' then
    if v_last_type is null or v_last_type not in ('clock_in', 'break_end') then
      raise exception 'invalid_time_punch';
    end if;
  end if;

  insert into public.time_punches (employee_id, punch_type, created_by)
  values (p_employee_id, p_punch_type, (select auth.uid()))
  returning id into v_punch_id;

  return v_punch_id;
end;
$$;

revoke all on function public.record_time_punch(uuid, text) from public, anon;
grant execute on function public.record_time_punch(uuid, text) to authenticated;

create or replace function public.get_latest_time_punches()
returns table (
  employee_id uuid,
  punch_type text,
  punched_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct on (p.employee_id)
    p.employee_id,
    p.punch_type,
    p.punched_at
  from public.time_punches p
  join public.employees e on e.id = p.employee_id
  where e.status = 'active'
    and (select auth.uid()) is not null
  order by p.employee_id, p.punched_at desc, p.id desc
$$;

revoke all on function public.get_latest_time_punches() from public, anon;
grant execute on function public.get_latest_time_punches() to authenticated;

notify pgrst, 'reload schema';
