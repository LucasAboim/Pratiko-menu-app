drop policy if exists "profiles self or admin select" on public.profiles;
create policy "profiles self or admin select"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or app_private.is_admin());

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update"
on public.profiles for update to authenticated
using (id = (select auth.uid()) or app_private.is_admin())
with check (id = (select auth.uid()) or app_private.is_admin());

drop policy if exists "accounts owner or admin all" on public.restaurant_accounts;
create policy "accounts owner or admin select"
on public.restaurant_accounts for select to authenticated
using (owner_profile_id = (select auth.uid()) or app_private.is_admin());

create policy "accounts owner or admin insert"
on public.restaurant_accounts for insert to authenticated
with check (owner_profile_id = (select auth.uid()) or app_private.is_admin());

create policy "accounts owner or admin update"
on public.restaurant_accounts for update to authenticated
using (owner_profile_id = (select auth.uid()) or app_private.is_admin())
with check (owner_profile_id = (select auth.uid()) or app_private.is_admin());

create policy "accounts owner or admin delete"
on public.restaurant_accounts for delete to authenticated
using (owner_profile_id = (select auth.uid()) or app_private.is_admin());

drop policy if exists "restaurants owner or admin mutate" on public.restaurants;
create policy "restaurants owner or admin insert"
on public.restaurants for insert to authenticated
with check (app_private.owns_account(account_id) or app_private.is_admin());

create policy "restaurants owner or admin update"
on public.restaurants for update to authenticated
using (app_private.owns_account(account_id) or app_private.is_admin())
with check (app_private.owns_account(account_id) or app_private.is_admin());

create policy "restaurants owner or admin delete"
on public.restaurants for delete to authenticated
using (app_private.owns_account(account_id) or app_private.is_admin());

drop policy if exists "menus owner or admin mutate" on public.menus;
create policy "menus owner or admin insert"
on public.menus for insert to authenticated
with check (app_private.owns_restaurant(restaurant_id) or app_private.is_admin());

create policy "menus owner or admin update"
on public.menus for update to authenticated
using (app_private.owns_restaurant(restaurant_id) or app_private.is_admin())
with check (app_private.owns_restaurant(restaurant_id) or app_private.is_admin());

create policy "menus owner or admin delete"
on public.menus for delete to authenticated
using (app_private.owns_restaurant(restaurant_id) or app_private.is_admin());

drop policy if exists "categories owner or admin mutate" on public.categories;
create policy "categories owner or admin insert"
on public.categories for insert to authenticated
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

create policy "categories owner or admin update"
on public.categories for update to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin())
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

create policy "categories owner or admin delete"
on public.categories for delete to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin());

drop policy if exists "items owner or admin mutate" on public.menu_items;
create policy "items owner or admin insert"
on public.menu_items for insert to authenticated
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

create policy "items owner or admin update"
on public.menu_items for update to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin())
with check (app_private.owns_menu(menu_id) or app_private.is_admin());

create policy "items owner or admin delete"
on public.menu_items for delete to authenticated
using (app_private.owns_menu(menu_id) or app_private.is_admin());

drop policy if exists "translations owner or admin mutate" on public.menu_item_translations;
create policy "translations owner or admin insert"
on public.menu_item_translations for insert to authenticated
with check (
  exists (
    select 1 from public.menu_items item
    where item.id = item_id and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
);

create policy "translations owner or admin update"
on public.menu_item_translations for update to authenticated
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

create policy "translations owner or admin delete"
on public.menu_item_translations for delete to authenticated
using (
  exists (
    select 1 from public.menu_items item
    where item.id = item_id and (app_private.owns_menu(item.menu_id) or app_private.is_admin())
  )
);

drop policy if exists "subscriptions admin mutate" on public.subscriptions;
create policy "subscriptions admin insert"
on public.subscriptions for insert to authenticated
with check (app_private.is_admin());

create policy "subscriptions admin update"
on public.subscriptions for update to authenticated
using (app_private.is_admin())
with check (app_private.is_admin());

create policy "subscriptions admin delete"
on public.subscriptions for delete to authenticated
using (app_private.is_admin());

