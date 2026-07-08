-- Set REPLICA IDENTITY FULL so Supabase Realtime can read all columns
-- for RLS policy evaluation on INSERT/UPDATE/DELETE events
alter table public.expenses replica identity full;
alter table public.expense_payers replica identity full;
alter table public.expense_splits replica identity full;
alter table public.trip_members replica identity full;
