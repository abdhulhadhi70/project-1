-- Outfitsing store. Everything is named store_*, so it sits beside the older
-- jewellery tables without touching them. Safe to run more than once.

-- Who may use the portal -----------------------------------------------------
create table if not exists public.store_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.store_owners enable row level security;
revoke all on public.store_owners from anon, authenticated;

-- Anyone who was an admin of the old site is the owner here.
do $$ begin
  if to_regclass('public.profiles') is not null then
    insert into public.store_owners (user_id)
      select id from public.profiles where role::text = 'admin' on conflict do nothing;
  end if;
end $$;

create or replace function public.store_is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.store_owners where user_id = (select auth.uid()));
$$;

-- Products -------------------------------------------------------------------
create sequence if not exists public.store_product_code start 101;

-- stock looks like [{"size":"S","qty":3},{"size":"M","qty":7}]
create or replace function public.store_valid_stock(s jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(s) <> 'array' then false else
    jsonb_array_length(s) between 1 and 20
    and not exists (
      select 1 from jsonb_array_elements(s) e
      where coalesce(jsonb_typeof(e -> 'size'), '') <> 'string' or length(e ->> 'size') not between 1 and 20
         or coalesce(e ->> 'qty', '') !~ '^[0-9]{1,5}$')
    and (select count(distinct e ->> 'size') from jsonb_array_elements(s) e) = jsonb_array_length(s)
  end;
$$;

create table if not exists public.store_products (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique default 'OF' || nextval('public.store_product_code'),
  name        text not null check (length(name) between 1 and 120),
  category    text not null check (length(category) between 1 and 40),
  price       integer not null check (price between 1 and 1000000),
  was_price   integer check (was_price > price),
  description text not null default '' check (length(description) <= 2000),
  care        text not null default '' check (length(care) <= 500),
  stock       jsonb not null check (public.store_valid_stock(stock)),
  photos      text[] not null default '{}' check (cardinality(photos) <= 6),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.store_products enable row level security;
revoke all on public.store_products from anon, authenticated;
grant select on public.store_products to anon, authenticated;
grant insert, update, delete on public.store_products to authenticated;
grant usage on sequence public.store_product_code to authenticated;
drop policy if exists "see products" on public.store_products;
create policy "see products" on public.store_products for select to anon, authenticated
  using (not hidden or (select public.store_is_owner()));
drop policy if exists "owner edits products" on public.store_products;
create policy "owner edits products" on public.store_products for all to authenticated
  using ((select public.store_is_owner())) with check ((select public.store_is_owner()));

-- Settings: one row ----------------------------------------------------------
create table if not exists public.store_settings (
  id           boolean primary key default true check (id),
  headline     text not null default 'Linen shirts, easy trousers and a good watch.' check (length(headline) between 1 and 120),
  intro        text not null default 'The new season for men.' check (length(intro) <= 240),
  hero_photo   text not null default '/img/hero.webp',
  whatsapp     text not null default '' check (whatsapp ~ '^([0-9]{10,15})?$'),
  instagram    text not null default '' check (instagram ~ '^[A-Za-z0-9._]{0,30}$'),
  free_over    integer not null default 1499 check (free_over >= 0),
  delivery_fee integer not null default 79 check (delivery_fee >= 0),
  returns      text not null default 'Send it back within 7 days, unworn, with its tags.' check (length(returns) <= 500),
  test_mode    boolean not null default true,
  upi_id       text not null default '' check (length(upi_id) <= 80)
);
insert into public.store_settings (id) values (true) on conflict do nothing;
alter table public.store_settings enable row level security;
-- The UPI ID is left out of what visitors can read; you send it yourself.
revoke all on public.store_settings from anon, authenticated;
grant select (id, headline, intro, hero_photo, whatsapp, instagram, free_over, delivery_fee, returns, test_mode)
  on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
drop policy if exists "see settings" on public.store_settings;
create policy "see settings" on public.store_settings for select to anon, authenticated using (true);
drop policy if exists "owner edits settings" on public.store_settings;
create policy "owner edits settings" on public.store_settings for update to authenticated
  using ((select public.store_is_owner())) with check ((select public.store_is_owner()));

create or replace function public.store_upi() returns text
language sql stable security definer set search_path = '' as $$
  select upi_id from public.store_settings where public.store_is_owner();
$$;

-- Orders ---------------------------------------------------------------------
create table if not exists public.store_orders (
  id         uuid primary key default gen_random_uuid(),
  ref        text not null unique check (ref ~ '^[A-Z0-9]{5}$'),
  items      jsonb not null,
  total      integer not null,
  status     text not null default 'enquiry' check (status in ('enquiry', 'paid', 'shipped', 'delivered', 'cancelled')),
  note       text not null default '' check (length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists store_orders_time on public.store_orders (created_at desc);
alter table public.store_orders enable row level security;
revoke all on public.store_orders from anon, authenticated;
grant select, delete on public.store_orders to authenticated;
grant update (note) on public.store_orders to authenticated;
drop policy if exists "owner sees orders" on public.store_orders;
create policy "owner sees orders" on public.store_orders for all to authenticated
  using ((select public.store_is_owner())) with check ((select public.store_is_owner()));

-- Called when a customer taps "Order on WhatsApp". Prices come from the
-- table, never from the browser. No personal details are taken.
create or replace function public.store_place_enquiry(p_ref text, p_items jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare i jsonb; p public.store_products; q integer; lines jsonb := '[]'; sum_ integer := 0; s public.store_settings;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'bad order';
  end if;
  -- Stops a script from filling the free database.
  if (select count(*) from public.store_orders where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'too many orders just now';
  end if;
  for i in select * from jsonb_array_elements(p_items) loop
    if coalesce(i ->> 'qty', '') !~ '^[0-9]{1,2}$' or (i ->> 'qty')::integer = 0 then raise exception 'bad quantity'; end if;
    q := (i ->> 'qty')::integer;
    select * into p from public.store_products where code = i ->> 'code' and not hidden;
    if not found or not exists (select 1 from jsonb_array_elements(p.stock) e where e ->> 'size' = i ->> 'size') then
      raise exception 'unknown product';
    end if;
    lines := lines || jsonb_build_object('code', p.code, 'name', p.name, 'size', i ->> 'size', 'qty', q, 'price', p.price, 'photo', coalesce(p.photos[1], ''));
    sum_ := sum_ + p.price * q;
  end loop;
  select * into s from public.store_settings;
  if sum_ < s.free_over then sum_ := sum_ + s.delivery_fee; end if;
  insert into public.store_orders (ref, items, total) values (p_ref, lines, sum_);
end $$;

-- Moves an order along. Stock goes down when it is paid, and comes back if a
-- paid order is cancelled or set back to enquiry.
create or replace function public.store_set_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.store_orders; i jsonb; p public.store_products; was boolean; now_ boolean; have integer; delta integer;
begin
  if not public.store_is_owner() then raise exception 'not allowed' using errcode = '42501'; end if;
  select * into o from public.store_orders where id = p_id for update;
  if not found then raise exception 'That order no longer exists.'; end if;
  was := o.status in ('paid', 'shipped', 'delivered');
  now_ := p_status in ('paid', 'shipped', 'delivered');
  if was <> now_ then
    for i in select * from jsonb_array_elements(o.items) order by value ->> 'code' loop
      delta := case when now_ then -(i ->> 'qty')::integer else (i ->> 'qty')::integer end;
      select * into p from public.store_products where code = i ->> 'code' for update;
      if not found then continue; end if;
      select (e ->> 'qty')::integer into have from jsonb_array_elements(p.stock) e where e ->> 'size' = i ->> 'size';
      if have is null then continue; end if;
      if have + delta < 0 then
        raise exception 'Only % left of % in size %. Change the stock first.', have, p.name, i ->> 'size';
      end if;
      update public.store_products set stock = (
        select jsonb_agg(case when e ->> 'size' = i ->> 'size' then jsonb_set(e, '{qty}', to_jsonb(have + delta)) else e end order by n)
        from jsonb_array_elements(p.stock) with ordinality t(e, n)) where id = p.id;
    end loop;
  end if;
  update public.store_orders set status = p_status where id = p_id;
end $$;

revoke execute on function public.store_set_status(uuid, text), public.store_upi() from public, anon;
grant execute on function public.store_set_status(uuid, text), public.store_upi() to authenticated;
grant execute on function public.store_place_enquiry(text, jsonb), public.store_is_owner() to anon, authenticated;

-- Photos ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store', 'store', true, 1572864, array['image/webp', 'image/jpeg', 'image/png']) on conflict (id) do nothing;
drop policy if exists "store owner photos" on storage.objects;
create policy "store owner photos" on storage.objects for all to authenticated
  using (bucket_id = 'store' and (select public.store_is_owner()))
  with check (bucket_id = 'store' and (select public.store_is_owner()));

-- Sample products, only if the store is empty ---------------------------------
insert into public.store_products (name, category, price, was_price, description, care, stock, photos, created_at)
select v.name, v.category, v.price, v.was, v.descr, v.care, v.stock::jsonb, v.photos, now() - v.n * interval '1 minute'
from (values
  (1, 'Rust linen overshirt', 'Shirts', 1899, 2399, 'Washed linen, worn open over a tee or buttoned up. One chest pocket.', '100% linen. Machine wash cold.', '[{"size":"S","qty":4},{"size":"M","qty":7},{"size":"L","qty":6},{"size":"XL","qty":2}]', array['/img/overshirt.webp']),
  (2, 'Sky linen shirt', 'Shirts', 1499, null, 'A light linen shirt with a soft collar and buttoned cuffs.', '100% linen. Machine wash cold.', '[{"size":"S","qty":3},{"size":"M","qty":8},{"size":"L","qty":5},{"size":"XL","qty":0}]', array['/img/shirt.webp', '/img/detail.webp']),
  (3, 'Olive band-collar kurta', 'Kurtas', 1699, null, 'Knee-length cotton kurta with a hidden button placket and side slits.', '100% cotton. Hand wash first time.', '[{"size":"S","qty":2},{"size":"M","qty":5},{"size":"L","qty":5},{"size":"XL","qty":3}]', array['/img/kurta.webp']),
  (4, 'Cream pleated trousers', 'Trousers', 1799, null, 'High-waisted cotton trousers with a double pleat and a straight leg.', '98% cotton, 2% elastane.', '[{"size":"30","qty":3},{"size":"32","qty":6},{"size":"34","qty":4},{"size":"36","qty":1}]', array['/img/trousers.webp']),
  (5, 'Navy knit polo', 'Shirts', 1299, 1599, 'Fine-knit polo with ribbed cuffs that hold their shape.', 'Cotton knit. Dry flat.', '[{"size":"S","qty":0},{"size":"M","qty":4},{"size":"L","qty":6},{"size":"XL","qty":4}]', array['/img/polo.webp']),
  (6, 'Charcoal soft blazer', 'Blazers', 3999, 4999, 'Unlined and unstructured, so it wears like a cardigan.', 'Wool blend. Dry clean only.', '[{"size":"S","qty":1},{"size":"M","qty":3},{"size":"L","qty":2},{"size":"XL","qty":1}]', array['/img/blazer.webp']),
  (7, 'Steel bracelet watch', 'Watches', 3499, null, 'Blue dial, steel bracelet with a folding clasp.', '40 mm case. Quartz.', '[{"size":"One size","qty":5}]', array['/img/steel.webp']),
  (8, 'Tan leather watch', 'Watches', 2499, 2999, 'Clean cream dial on a stitched tan leather strap.', '38 mm case. Quartz.', '[{"size":"One size","qty":2}]', array['/img/tan.webp'])
) as v (n, name, category, price, was, descr, care, stock, photos)
where not exists (select 1 from public.store_products)
order by v.n;

notify pgrst, 'reload schema';
