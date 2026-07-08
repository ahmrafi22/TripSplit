drop policy if exists "Anyone can view trips" on public.trips;

create policy "Anyone can view trips"
  on public.trips for select
  using (auth.role() = 'authenticated');
