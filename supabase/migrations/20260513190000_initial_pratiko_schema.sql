-- Pratiko initial Supabase schema.
-- Apply from the Supabase SQL editor or Supabase CLI after setting project env vars.

create extension if not exists pgcrypto;
create extension if not exists citext;

create schema if not exists app_private;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_user_role') then
    create type public.app_user_role as enum ('admin', 'restaurant');
  end if;
  if not exists (select 1 from pg_type where typname = 'restaurant_status') then
    create type public.restaurant_status as enum ('pending', 'approved', 'rejected', 'suspended');
  end if;
  if not exists (select 1 from pg_type where typname = 'menu_status') then
    create type public.menu_status as enum ('draft', 'published');
  end if;
  if not exists (select 1 from pg_type where typname = 'menu_language') then
    create type public.menu_language as enum ('pt', 'en', 'es', 'fr');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_user_role not null default 'restaurant',
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurant_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_profile_id uuid not null references public.profiles(id) on delete cascade,
  status public.restaurant_status not null default 'pending',
  owner_name text not null,
  phone text not null,
  base_language public.menu_language not null default 'pt' check (base_language in ('pt', 'en')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id)
);

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.restaurant_accounts(id) on delete cascade,
  name text not null,
  slug text not null,
  phone text,
  email citext,
  cuisine_type text not null,
  location text not null,
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (slug),
  unique (account_id, slug)
);

create table if not exists public.menus (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  title text not null,
  slug text not null,
  language_base public.menu_language not null default 'pt' check (language_base in ('pt', 'en')),
  theme jsonb not null default '{"accent":"#10b981","background":"#fff7ed","text":"#18181b","radius":"8"}'::jsonb,
  status public.menu_status not null default 'draft',
  qr_code_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (restaurant_id, slug)
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  name text not null,
  slug text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (menu_id, slug)
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  description text,
  ai_info text,
  image_url text,
  price numeric(10, 2) not null check (price >= 0),
  allergens text[] not null default '{}',
  spicy_level smallint check (spicy_level between 0 and 5),
  item_type text not null default 'other' check (item_type in ('starter', 'main', 'drink', 'dessert', 'other')),
  sort_order integer not null default 0,
  likes_count integer not null default 0 check (likes_count >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_item_translations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items(id) on delete cascade,
  language public.menu_language not null,
  translated_name text not null,
  translated_description text,
  model text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (item_id, language)
);

create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  anon_id text not null check (char_length(anon_id) between 16 and 128),
  created_at timestamptz not null default now(),
  unique (menu_item_id, anon_id)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  restaurant_account_id uuid not null unique references public.restaurant_accounts(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'free',
  current_period_end timestamptz,
  manual_premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.menu_scans (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  anon_id text,
  user_agent text,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.item_views (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  anon_id text,
  created_at timestamptz not null default now()
);

create index if not exists idx_restaurant_accounts_owner on public.restaurant_accounts(owner_profile_id);
create index if not exists idx_restaurants_account on public.restaurants(account_id);
create index if not exists idx_menus_restaurant on public.menus(restaurant_id);
create index if not exists idx_categories_menu_sort on public.categories(menu_id, sort_order);
create index if not exists idx_menu_items_menu_sort on public.menu_items(menu_id, sort_order);
create index if not exists idx_menu_items_category_sort on public.menu_items(category_id, sort_order);
create index if not exists idx_menu_item_translations_item_language on public.menu_item_translations(item_id, language);
create index if not exists idx_likes_item on public.likes(menu_item_id);
create index if not exists idx_menu_scans_menu_created on public.menu_scans(menu_id, created_at desc);
create index if not exists idx_item_views_item_created on public.item_views(menu_item_id, created_at desc);

create or replace function app_private.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_restaurants_updated_at on public.restaurants;
create trigger touch_restaurants_updated_at
before update on public.restaurants
for each row execute function app_private.touch_updated_at();

drop trigger if exists touch_menus_updated_at on public.menus;
create trigger touch_menus_updated_at
before update on public.menus
for each row execute function app_private.touch_updated_at();

drop trigger if exists touch_categories_updated_at on public.categories;
create trigger touch_categories_updated_at
before update on public.categories
for each row execute function app_private.touch_updated_at();

drop trigger if exists touch_menu_items_updated_at on public.menu_items;
create trigger touch_menu_items_updated_at
before update on public.menu_items
for each row execute function app_private.touch_updated_at();

drop trigger if exists touch_menu_item_translations_updated_at on public.menu_item_translations;
create trigger touch_menu_item_translations_updated_at
before update on public.menu_item_translations
for each row execute function app_private.touch_updated_at();

drop trigger if exists touch_subscriptions_updated_at on public.subscriptions;
create trigger touch_subscriptions_updated_at
before update on public.subscriptions
for each row execute function app_private.touch_updated_at();

create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    coalesce((new.raw_app_meta_data ->> 'role')::public.app_user_role, 'restaurant'::public.app_user_role),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'owner_name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function app_private.handle_new_user();

create or replace function app_private.current_role()
returns public.app_user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function app_private.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(app_private.current_role() = 'admin'::public.app_user_role, false)
$$;

create or replace function app_private.owns_account(account_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.restaurant_accounts account
    where account.id = account_id
      and account.owner_profile_id = auth.uid()
  )
$$;

create or replace function app_private.owns_restaurant(restaurant_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.restaurants restaurant
    join public.restaurant_accounts account on account.id = restaurant.account_id
    where restaurant.id = restaurant_id
      and account.owner_profile_id = auth.uid()
  )
$$;

create or replace function app_private.owns_menu(menu_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.menus menu
    join public.restaurants restaurant on restaurant.id = menu.restaurant_id
    join public.restaurant_accounts account on account.id = restaurant.account_id
    where menu.id = menu_id
      and account.owner_profile_id = auth.uid()
  )
$$;

create or replace function app_private.menu_is_public(menu_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.menus menu
    join public.restaurants restaurant on restaurant.id = menu.restaurant_id
    join public.restaurant_accounts account on account.id = restaurant.account_id
    where menu.id = menu_id
      and menu.status = 'published'
      and account.status = 'approved'
  )
$$;

create or replace function app_private.sync_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.menu_items
    set likes_count = likes_count + 1
    where id = new.menu_item_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.menu_items
    set likes_count = greatest(likes_count - 1, 0)
    where id = old.menu_item_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists likes_count_insert on public.likes;
create trigger likes_count_insert
after insert on public.likes
for each row execute function app_private.sync_likes_count();

drop trigger if exists likes_count_delete on public.likes;
create trigger likes_count_delete
after delete on public.likes
for each row execute function app_private.sync_likes_count();

alter table public.profiles enable row level security;
alter table public.restaurant_accounts enable row level security;
alter table public.restaurants enable row level security;
alter table public.menus enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_translations enable row level security;
alter table public.likes enable row level security;
alter table public.subscriptions enable row level security;
alter table public.menu_scans enable row level security;
alter table public.item_views enable row level security;

drop policy if exists "profiles self or admin select" on public.profiles;
create policy "profiles self or admin select"
on public.profiles for select to authenticated
using (id = auth.uid() or app_private.is_admin());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update"
on public.profiles for update to authenticated
using (id = auth.uid() or app_private.is_admin())
with check (id = auth.uid() or app_private.is_admin());

drop policy if exists "accounts owner or admin all" on public.restaurant_accounts;
create policy "accounts owner or admin all"
on public.restaurant_accounts for all to authenticated
using (owner_profile_id = auth.uid() or app_private.is_admin())
with check (owner_profile_id = auth.uid() or app_private.is_admin());

drop policy if exists "restaurants public approved read" on public.restaurants;
create policy "restaurants public approved read"
on public.restaurants for select to anon, authenticated
using (
  exists (
    select 1
    from public.restaurant_accounts account
    where account.id = restaurants.account_id
      and account.status = 'approved'
  )
  or app_private.owns_account(account_id)
  or app_private.is_admin()
);

drop policy if exists "restaurants owner or admin mutate" on public.restaurants;
create policy "restaurants owner or admin mutate"
on public.restaurants for all to authenticated
using (app_private.owns_account(account_id) or app_private.is_admin())
with check (app_private.owns_account(account_id) or app_private.is_admin());

drop policy if exists "menus public published read" on public.menus;
create policy "menus public published read"
on public.menus for select to anon, authenticated
using (
  app_private.menu_is_public(id)
  or app_private.owns_restaurant(restaurant_id)
  or app_private.is_admin()
);

drop policy if exists "menus owner or admin mutate" on public.menus;
create policy "menus owner or admin mutate"
on public.menus for all to authenticated
using (app_private.owns_restaurant(restaurant_id) or app_private.is_admin())
with check (app_private.owns_restaurant(restaurant_id) or app_private.is_admin());

drop policy if exists "categories public or owner read" on public.categories;
create policy "categories public or owner read"
on public.categories for select to anon, authenticated
using (
  app_private.menu_is_public(menu_id)
  or app_private.owns_menu(menu_id)
  or app_private.is_admin()
);

drop policy if exists "categories owner or admin mutate" on public.categories;
create policy "categories owner or admin mutate"
on public.categories for all to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin())
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

drop policy if exists "items public or owner read" on public.menu_items;
create policy "items public or owner read"
on public.menu_items for select to anon, authenticated
using (
  (is_available = true and app_private.menu_is_public(menu_id))
  or app_private.owns_menu(menu_id)
  or app_private.is_admin()
);

drop policy if exists "items owner or admin mutate" on public.menu_items;
create policy "items owner or admin mutate"
on public.menu_items for all to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin())
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

drop policy if exists "translations public or owner read" on public.menu_item_translations;
create policy "translations public or owner read"
on public.menu_item_translations for select to anon, authenticated
using (
  exists (
    select 1
    from public.menu_items item
    where item.id = menu_item_translations.item_id
      and (
        (item.is_available = true and app_private.menu_is_public(item.menu_id))
        or app_private.owns_menu(item.menu_id)
        or app_private.is_admin()
      )
  )
);

drop policy if exists "translations owner or admin mutate" on public.menu_item_translations;
create policy "translations owner or admin mutate"
on public.menu_item_translations for all to authenticated
using (
  exists (
    select 1 from public.menu_items item
    where item.id = item_id and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
)
with check (
  exists (
    select 1 from public.menu_items item
    where item.id = item_id and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
);

drop policy if exists "likes public insert" on public.likes;
create policy "likes public insert"
on public.likes for insert to anon, authenticated
with check (
  exists (
    select 1 from public.menu_items item
    where item.id = menu_item_id
      and item.is_available = true
      and app_private.menu_is_public(item.menu_id)
  )
);

drop policy if exists "likes owner or admin read" on public.likes;
create policy "likes owner or admin read"
on public.likes for select to authenticated
using (
  exists (
    select 1 from public.menu_items item
    where item.id = menu_item_id
      and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
);

drop policy if exists "subscriptions owner or admin read" on public.subscriptions;
create policy "subscriptions owner or admin read"
on public.subscriptions for select to authenticated
using (app_private.owns_account(restaurant_account_id) or app_private.is_admin());

drop policy if exists "subscriptions admin mutate" on public.subscriptions;
create policy "subscriptions admin mutate"
on public.subscriptions for all to authenticated
using (app_private.is_admin())
with check (app_private.is_admin());

drop policy if exists "menu scans public insert" on public.menu_scans;
create policy "menu scans public insert"
on public.menu_scans for insert to anon, authenticated
with check (app_private.menu_is_public(menu_id));

drop policy if exists "menu scans owner read" on public.menu_scans;
create policy "menu scans owner read"
on public.menu_scans for select to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin());

drop policy if exists "item views public insert" on public.item_views;
create policy "item views public insert"
on public.item_views for insert to anon, authenticated
with check (
  exists (
    select 1 from public.menu_items item
    where item.id = menu_item_id
      and item.is_available = true
      and app_private.menu_is_public(item.menu_id)
  )
);

drop policy if exists "item views owner read" on public.item_views;
create policy "item views owner read"
on public.item_views for select to authenticated
using (
  exists (
    select 1 from public.menu_items item
    where item.id = menu_item_id
      and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "menu images public read" on storage.objects;
create policy "menu images public read"
on storage.objects for select to anon, authenticated
using (bucket_id = 'menu-images');

drop policy if exists "menu images owner insert" on storage.objects;
create policy "menu images owner insert"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'menu-images'
  and (
    app_private.is_admin()
    or app_private.owns_restaurant((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "menu images owner update" on storage.objects;
create policy "menu images owner update"
on storage.objects for update to authenticated
using (
  bucket_id = 'menu-images'
  and (
    app_private.is_admin()
    or app_private.owns_restaurant((storage.foldername(name))[1]::uuid)
  )
)
with check (
  bucket_id = 'menu-images'
  and (
    app_private.is_admin()
    or app_private.owns_restaurant((storage.foldername(name))[1]::uuid)
  )
);

drop policy if exists "menu images owner delete" on storage.objects;
create policy "menu images owner delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'menu-images'
  and (
    app_private.is_admin()
    or app_private.owns_restaurant((storage.foldername(name))[1]::uuid)
  )
);

grant usage on schema public to anon, authenticated;
grant usage on schema app_private to anon, authenticated;
grant execute on all functions in schema app_private to anon, authenticated;

grant select on public.restaurants, public.menus, public.categories, public.menu_item_translations to anon;
grant select (
  id,
  menu_id,
  category_id,
  name,
  description,
  image_url,
  price,
  allergens,
  spicy_level,
  item_type,
  sort_order,
  likes_count,
  is_available,
  created_at,
  updated_at
) on public.menu_items to anon;
grant insert on public.likes, public.menu_scans, public.item_views to anon;

grant select, insert, update, delete on
  public.profiles,
  public.restaurant_accounts,
  public.restaurants,
  public.menus,
  public.categories,
  public.menu_items,
  public.menu_item_translations,
  public.likes,
  public.subscriptions,
  public.menu_scans,
  public.item_views
to authenticated;
