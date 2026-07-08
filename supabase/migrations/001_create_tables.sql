create extension if not exists "pgcrypto";

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text not null,
  joined_at timestamptz not null default now(),
  unique(trip_id, user_id)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  category text not null,
  amount numeric not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.expense_payers (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  member_id uuid not null references public.trip_members(id) on delete cascade,
  amount numeric not null
);

create table if not exists public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid not null references public.expenses(id) on delete cascade,
  member_id uuid not null references public.trip_members(id) on delete cascade
);

do $$ begin
  if not exists (select 1 from pg_indexes where indexname = 'idx_trip_members_trip_id') then
    create index idx_trip_members_trip_id on public.trip_members(trip_id);
  end if;
  if not exists (select 1 from pg_indexes where indexname = 'idx_expenses_trip_id') then
    create index idx_expenses_trip_id on public.expenses(trip_id);
  end if;
  if not exists (select 1 from pg_indexes where indexname = 'idx_expense_payers_expense_id') then
    create index idx_expense_payers_expense_id on public.expense_payers(expense_id);
  end if;
  if not exists (select 1 from pg_indexes where indexname = 'idx_expense_splits_expense_id') then
    create index idx_expense_splits_expense_id on public.expense_splits(expense_id);
  end if;
end $$;

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_payers enable row level security;
alter table public.expense_splits enable row level security;

create or replace function public.is_trip_member(trip_id uuid, user_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.trip_members
    where trip_members.trip_id = $1 and trip_members.user_id = $2
  );
$$ language sql security definer;

drop policy if exists "Anyone can view trips" on public.trips;
create policy "Anyone can view trips"
  on public.trips for select
  using (auth.role() = 'authenticated');

drop policy if exists "Users can create trips" on public.trips;
create policy "Users can create trips"
  on public.trips for insert
  with check (auth.uid() = created_by);

drop policy if exists "Members can view trip members" on public.trip_members;
create policy "Members can view trip members"
  on public.trip_members for select
  using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "Users can join trips" on public.trip_members;
create policy "Users can join trips"
  on public.trip_members for insert
  with check (auth.uid() = user_id);

drop policy if exists "Members can view expenses" on public.expenses;
create policy "Members can view expenses"
  on public.expenses for select
  using (public.is_trip_member(trip_id, auth.uid()));

drop policy if exists "Members can create expenses" on public.expenses;
create policy "Members can create expenses"
  on public.expenses for insert
  with check (
    public.is_trip_member(trip_id, auth.uid()) and
    auth.uid() = created_by
  );

drop policy if exists "Members can view expense payers" on public.expense_payers;
create policy "Members can view expense payers"
  on public.expense_payers for select
  using (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));

drop policy if exists "Members can create expense payers" on public.expense_payers;
create policy "Members can create expense payers"
  on public.expense_payers for insert
  with check (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));

drop policy if exists "Members can view expense splits" on public.expense_splits;
create policy "Members can view expense splits"
  on public.expense_splits for select
  using (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));

drop policy if exists "Members can create expense splits" on public.expense_splits;
create policy "Members can create expense splits"
  on public.expense_splits for insert
  with check (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));
