-- AGRIVISION — run in Supabase SQL Editor (PostgreSQL)

create extension if not exists "pgcrypto";

create type public.user_role as enum (
  'super_admin',
  'staff',
  'business_management'
);

create type public.drying_method as enum ('mechanical', 'solar');

create type public.drying_status as enum (
  'scheduled',
  'in_progress',
  'completed',
  'cancelled'
);

create type public.batch_status as enum (
  'procurement',
  'drying',
  'storage',
  'selling',
  'sold'
);

create type public.cost_category as enum (
  'labor',
  'diesel',
  'maintenance',
  'transportation',
  'electric'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role public.user_role not null default 'staff',
  created_at timestamptz not null default now()
);

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  contact text,
  job_title text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.palay_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text not null unique,
  season text,
  variety text,
  status public.batch_status not null default 'procurement',
  notes text,
  created_at timestamptz not null default now()
);

create table public.procurement (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.palay_batches (id) on delete set null,
  farmer_name text not null,
  farmer_contact text,
  agent_name text,
  truck_plate text,
  bags integer default 0,
  variety text not null,
  weight_kg numeric(12, 2) not null check (weight_kg > 0),
  moisture_percent numeric(5, 2) check (moisture_percent >= 0 and moisture_percent <= 100),
  price_per_kg numeric(12, 2) not null check (price_per_kg >= 0),
  total_amount numeric(14, 2) generated always as (weight_kg * price_per_kg) stored,
  season text,
  is_sold boolean not null default false,
  procured_at date not null default current_date,
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.drying_schedules (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.palay_batches (id) on delete set null,
  scheduled_date date not null,
  time_slot_start time not null,
  time_slot_end time not null,
  drying_method public.drying_method not null,
  dryer_unit text not null default 'default',
  status public.drying_status not null default 'scheduled',
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (time_slot_end > time_slot_start)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.palay_batches (id) on delete set null,
  buying_id uuid references public.procurement (id) on delete set null,
  transaction_type text not null check (
    transaction_type in ('drying', 'sale', 'haul')
  ),
  drying_method public.drying_method,
  bags integer check (bags is null or bags >= 0),
  weight_kg numeric(12, 2) check (weight_kg is null or weight_kg >= 0),
  moisture_before numeric(5, 2),
  moisture_after numeric(5, 2),
  drying_cost numeric(12, 2) check (drying_cost is null or drying_cost >= 0),
  buyer_name text,
  buyer_contact text,
  truck_plate text,
  unit_price numeric(12, 2),
  sale_amount numeric(14, 2),
  haul_route text,
  haul_cost numeric(12, 2),
  season text,
  transaction_date date not null default current_date,
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.operational_costs (
  id uuid primary key default gen_random_uuid(),
  category public.cost_category not null,
  amount numeric(12, 2) not null check (amount >= 0),
  description text,
  cost_date date not null default current_date,
  batch_id uuid references public.palay_batches (id) on delete set null,
  worker_id uuid references public.workers (id) on delete set null,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.haul_schedules (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.palay_batches (id) on delete set null,
  scheduled_date date not null,
  time_slot_start time not null,
  time_slot_end time not null,
  vehicle_unit text not null default 'truck-1',
  pickup_location text,
  delivery_location text,
  status public.drying_status not null default 'scheduled',
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (time_slot_end > time_slot_start)
);

-- 1. Add renter_name to drying_schedules
ALTER TABLE IF EXISTS drying_schedules 
ADD COLUMN IF NOT EXISTS renter_name TEXT;

-- 2. Create drying_logs table (persists dryer loading/unloading)
CREATE TABLE IF NOT EXISTS drying_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dryer_name TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('loading', 'unloading')),
  bags INTEGER NOT NULL DEFAULT 0,
  weight_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  moisture_percent NUMERIC(5,2),
  log_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Create maintenance_logs table (persists resource/machine maintenance)
CREATE TABLE IF NOT EXISTS maintenance_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  resource_name TEXT NOT NULL,
  status TEXT NOT NULL,
  maintenance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  cost NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS (Row Level Security) and grant public policies if using custom session auth
ALTER TABLE drying_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated read/write on drying_logs" 
  ON drying_logs FOR ALL USING (true);

CREATE POLICY "Allow authenticated read/write on maintenance_logs" 
  ON maintenance_logs FOR ALL USING (true);

create index idx_procurement_date on public.procurement (procured_at);
create index idx_procurement_season on public.procurement (season);
create index idx_drying_schedules_date on public.drying_schedules (scheduled_date);
create index idx_transactions_date on public.transactions (transaction_date);
create index idx_operational_costs_date on public.operational_costs (cost_date);

alter table public.profiles enable row level security;
alter table public.workers enable row level security;
alter table public.palay_batches enable row level security;
alter table public.procurement enable row level security;
alter table public.drying_schedules enable row level security;
alter table public.transactions enable row level security;
alter table public.operational_costs enable row level security;
alter table public.haul_schedules enable row level security;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create policy "profiles read own or admin"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.current_user_role() = 'super_admin'
  );

create policy "profiles update own or admin"
  on public.profiles for update
  using (
    auth.uid() = id
    or public.current_user_role() = 'super_admin'
  );

create policy "authenticated read workers"
  on public.workers for select to authenticated using (true);

create policy "staff manage workers"
  on public.workers for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read batches"
  on public.palay_batches for select to authenticated using (true);

create policy "staff manage batches"
  on public.palay_batches for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read procurement"
  on public.procurement for select to authenticated using (true);

create policy "staff manage procurement"
  on public.procurement for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read drying schedules"
  on public.drying_schedules for select to authenticated using (true);

create policy "staff manage drying schedules"
  on public.drying_schedules for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read transactions"
  on public.transactions for select to authenticated using (true);

create policy "staff manage transactions"
  on public.transactions for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read costs"
  on public.operational_costs for select to authenticated using (true);

create policy "staff manage costs"
  on public.operational_costs for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create policy "authenticated read haul schedules"
  on public.haul_schedules for select to authenticated using (true);

create policy "staff manage haul schedules"
  on public.haul_schedules for all to authenticated
  using (public.current_user_role() in ('super_admin', 'staff'))
  with check (public.current_user_role() in ('super_admin', 'staff'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    coalesce(
      (new.raw_user_meta_data ->> 'role')::public.user_role,
      'staff'::public.user_role
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
