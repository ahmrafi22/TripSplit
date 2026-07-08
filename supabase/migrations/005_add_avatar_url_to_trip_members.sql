alter table public.trip_members add column if not exists avatar_url text;

drop policy if exists "Members can update own avatar" on public.trip_members;
create policy "Members can update own avatar"
  on public.trip_members for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
