create or replace function app_private.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

alter table public.restaurants
  alter column email type text using email::text;

drop policy if exists "menu images public read" on storage.objects;

create index if not exists idx_restaurant_accounts_reviewed_by
  on public.restaurant_accounts(reviewed_by);

drop extension if exists citext;

