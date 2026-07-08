-- Allow trip creator to delete their trip
drop policy if exists "Creator can delete trip" on public.trips;
create policy "Creator can delete trip"
  on public.trips for delete
  using (created_by = auth.uid());

-- Allow trip members to delete trip members (needed for trip deletion cascade)
drop policy if exists "Members can delete trip members" on public.trip_members;
create policy "Members can delete trip members"
  on public.trip_members for delete
  using (public.is_trip_member(trip_id, auth.uid()));
