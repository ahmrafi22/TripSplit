-- Allow expense creator to update their own expense
drop policy if exists "Creator can update expense" on public.expenses;
create policy "Creator can update expense"
  on public.expenses for update
  using (created_by = auth.uid());

-- Allow expense creator to delete their own expense
drop policy if exists "Creator can delete expense" on public.expenses;
create policy "Creator can delete expense"
  on public.expenses for delete
  using (created_by = auth.uid());

-- Allow trip members to delete expense payers (needed for expense deletion/update)
drop policy if exists "Members can delete expense payers" on public.expense_payers;
create policy "Members can delete expense payers"
  on public.expense_payers for delete
  using (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));

-- Allow trip members to delete expense splits (needed for expense deletion/update)
drop policy if exists "Members can delete expense splits" on public.expense_splits;
create policy "Members can delete expense splits"
  on public.expense_splits for delete
  using (exists (
    select 1 from public.expenses e
    join public.trip_members tm on tm.trip_id = e.trip_id
    where e.id = expense_id and tm.user_id = auth.uid()
  ));
