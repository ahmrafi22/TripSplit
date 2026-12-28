-- Any member could remove any other member from a trip (and, through the
-- cascade, their payer and split rows). The app never deletes members directly,
-- and deleting a trip cascades without needing this policy.
drop policy if exists "Members can delete trip members" on public.trip_members;

-- Any member could rewrite who paid / who owes on someone else's expense by
-- calling the API directly. Limit writes to the expense creator, matching the app,
-- and require the referenced member to belong to the same trip.
drop policy if exists "Members can create expense payers" on public.expense_payers;
drop policy if exists "Creator can create expense payers" on public.expense_payers;
create policy "Creator can create expense payers"
  on public.expense_payers for insert
  with check (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.id = member_id and e.created_by = auth.uid()
  ));

drop policy if exists "Members can create expense splits" on public.expense_splits;
drop policy if exists "Creator can create expense splits" on public.expense_splits;
create policy "Creator can create expense splits"
  on public.expense_splits for insert
  with check (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.id = member_id and e.created_by = auth.uid()
  ));

drop policy if exists "Members can delete expense payers" on public.expense_payers;
drop policy if exists "Creator can delete expense payers" on public.expense_payers;
create policy "Creator can delete expense payers"
  on public.expense_payers for delete
  using (exists (
    select 1 from public.expenses e
    where e.id = expense_id and e.created_by = auth.uid()
  ));

drop policy if exists "Members can delete expense splits" on public.expense_splits;
drop policy if exists "Creator can delete expense splits" on public.expense_splits;
create policy "Creator can delete expense splits"
  on public.expense_splits for delete
  using (exists (
    select 1 from public.expenses e
    where e.id = expense_id and e.created_by = auth.uid()
  ));

-- Pin the search path of the security definer helper
alter function public.is_trip_member(uuid, uuid) set search_path = public;
