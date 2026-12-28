-- Offline use: phones send expenses that were saved earlier, sometimes twice
-- (the first try arrived but the reply was lost) and sometimes out of order.

-- When the expense was last edited on its owner's device, so an old edit that
-- arrives late can't replace a newer one.
alter table public.expenses add column if not exists edited_at timestamptz;

-- Remembers deleted expenses, so a repeated "add" can't bring one back.
create table if not exists public.deleted_expenses (
  id uuid not null,
  deleted_by uuid not null references auth.users(id) on delete cascade,
  deleted_at timestamptz not null default now(),
  primary key (id, deleted_by)
);

alter table public.deleted_expenses enable row level security;

drop policy if exists "Users can view own deleted expenses" on public.deleted_expenses;
create policy "Users can view own deleted expenses"
  on public.deleted_expenses for select
  using (deleted_by = auth.uid());

drop policy if exists "Users can record own deleted expenses" on public.deleted_expenses;
create policy "Users can record own deleted expenses"
  on public.deleted_expenses for insert
  with check (deleted_by = auth.uid());

grant select, insert on public.deleted_expenses to authenticated;

-- Adds or edits an expense with its payers and splits in one step, so a dropped
-- connection can't leave it half saved. Runs with the caller's own permissions.
-- Returns 'saved', 'stale' (a newer edit is already there) or 'gone' (deleted).
create or replace function public.save_expense(
  p_id uuid,
  p_trip_id uuid,
  p_is_new boolean,
  p_title text,
  p_category text,
  p_amount numeric,
  p_payers jsonb,
  p_split uuid[],
  p_created_at timestamptz,
  p_edited_at timestamptz
) returns text
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_edited_at timestamptz := least(p_edited_at, now());
begin
  if p_is_new then
    if exists (select 1 from deleted_expenses where id = p_id and deleted_by = auth.uid()) then
      return 'gone';
    end if;

    insert into expenses (id, trip_id, title, category, amount, created_by, created_at)
    values (p_id, p_trip_id, p_title, p_category, p_amount, auth.uid(), least(p_created_at, now()))
    on conflict (id) do nothing;
  end if;

  update expenses
  set title = p_title, category = p_category, amount = p_amount, edited_at = v_edited_at
  where id = p_id
    and trip_id = p_trip_id
    and created_by = auth.uid()
    and (edited_at is null or edited_at <= v_edited_at);

  if not found then
    if exists (
      select 1 from expenses
      where id = p_id and trip_id = p_trip_id and created_by = auth.uid()
    ) then
      return 'stale';
    end if;
    return 'gone';
  end if;

  delete from expense_payers where expense_id = p_id;
  insert into expense_payers (expense_id, member_id, amount)
  select p_id, (payer->>'id')::uuid, (payer->>'amount')::numeric
  from jsonb_array_elements(p_payers) as payer;

  delete from expense_splits where expense_id = p_id;
  insert into expense_splits (expense_id, member_id)
  select p_id, unnest(p_split);

  return 'saved';
end;
$$;

-- Deletes the caller's own expense and remembers that it is gone.
create or replace function public.delete_expense(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from expenses where id = p_id and created_by = auth.uid();
  insert into deleted_expenses (id, deleted_by) values (p_id, auth.uid())
  on conflict do nothing;
end;
$$;

revoke execute on function public.save_expense(uuid, uuid, boolean, text, text, numeric, jsonb, uuid[], timestamptz, timestamptz) from public, anon;
revoke execute on function public.delete_expense(uuid) from public, anon;
grant execute on function public.save_expense(uuid, uuid, boolean, text, text, numeric, jsonb, uuid[], timestamptz, timestamptz) to authenticated;
grant execute on function public.delete_expense(uuid) to authenticated;

-- Make the new functions available to the app right away
notify pgrst, 'reload schema';
