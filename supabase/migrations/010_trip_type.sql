-- The kind of trip (sea, hills, haor...), chosen when it is created. The app uses
-- it to pick fitting expense suggestions and category names. Empty for older trips
-- and for trips that fit none of the types.
alter table public.trips add column if not exists type text;

-- Make the new column available to the app right away
notify pgrst, 'reload schema';
