-- Ditta — Supabase schema (MVP)
--
-- Ejecutar en el SQL Editor de Supabase.
-- La demo local usa `.data/db.json`; este esquema es la base para producción.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('platform', 'store')),
  store_id uuid,
  password_reset_hash text,
  password_reset_expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  profile text not null,
  photo_url text,
  address text not null,
  category text not null default 'Otros',
  neighborhood text not null default '',
  province text not null default '',
  latitude double precision,
  longitude double precision,
  contact text not null,
  whatsapp text not null,
  email text,
  theme_id text not null default 'original',
  instagram_token text,
  mp_access_token text,
  mp_refresh_token text,
  mp_user_id text,
  mp_token_expires_at timestamptz,
  mp_scope text,
  mp_connected_at timestamptz,
  mp_connection_status text
    constraint stores_mp_connection_status_check
    check (mp_connection_status in ('connected', 'expired', 'revoked')),
  transfer_alias text,
  transfer_discount_percent integer not null default 0
    check (transfer_discount_percent >= 0 and transfer_discount_percent <= 100),
  status text not null default 'active' check (status in ('pending', 'active', 'suspended')),
  plan text not null default 'trial' check (plan in ('trial', 'pro')),
  reserve_on_holidays boolean not null default true,
  owner_email text,
  delivery_notes text,
  mi_correo_enabled boolean not null default false,
  mi_correo_environment text not null default 'test'
    check (mi_correo_environment in ('test', 'production')),
  mi_correo_customer_id text,
  mi_correo_user text,
  mi_correo_password text,
  mi_correo_origin_postal_code text,
  package_weight_grams integer not null default 1000
    check (package_weight_grams > 0),
  package_height_cm integer not null default 20 check (package_height_cm > 0),
  package_width_cm integer not null default 20 check (package_width_cm > 0),
  package_length_cm integer not null default 20 check (package_length_cm > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migraciones incrementales para bases creadas con versiones anteriores.
alter table public.stores
  add column if not exists category text not null default 'Otros',
  add column if not exists neighborhood text not null default '',
  add column if not exists province text not null default '',
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists plan text not null default 'pro',
  add column if not exists reserve_on_holidays boolean not null default true,
  add column if not exists transfer_alias text,
  add column if not exists transfer_discount_percent integer not null default 0
    check (transfer_discount_percent >= 0 and transfer_discount_percent <= 100),
  add column if not exists mi_correo_enabled boolean not null default false,
  add column if not exists mi_correo_environment text not null default 'test',
  add column if not exists mi_correo_customer_id text,
  add column if not exists mi_correo_user text,
  add column if not exists mi_correo_password text,
  add column if not exists mi_correo_origin_postal_code text,
  add column if not exists package_weight_grams integer not null default 1000,
  add column if not exists package_height_cm integer not null default 20,
  add column if not exists package_width_cm integer not null default 20,
  add column if not exists package_length_cm integer not null default 20,
  add column if not exists mp_refresh_token text,
  add column if not exists mp_user_id text,
  add column if not exists mp_token_expires_at timestamptz,
  add column if not exists mp_scope text,
  add column if not exists mp_connected_at timestamptz,
  add column if not exists mp_connection_status text;

alter table public.stores
  drop constraint if exists stores_mp_connection_status_check;
alter table public.stores
  add constraint stores_mp_connection_status_check
  check (mp_connection_status in ('connected', 'expired', 'revoked'));

alter table public.stores
  drop constraint if exists stores_mi_correo_environment_check;
alter table public.stores
  add constraint stores_mi_correo_environment_check
  check (mi_correo_environment in ('test', 'production'));

-- Las tiendas existentes quedan grandfathered en Pro; las nuevas arrancan en trial.
alter table public.stores alter column plan set default 'trial';
alter table public.stores drop constraint if exists stores_plan_check;
alter table public.stores add constraint stores_plan_check
  check (plan in ('trial', 'pro'));

alter table public.stores alter column status set default 'active';

alter table public.users
  drop constraint if exists users_store_id_fkey;

alter table public.users
  add constraint users_store_id_fkey
  foreign key (store_id) references public.stores (id) on delete set null;

-- Recuperación de contraseña: solo se guarda el HMAC del token y su vencimiento.
alter table public.users
  add column if not exists password_reset_hash text,
  add column if not exists password_reset_expires_at timestamptz;

create unique index if not exists users_password_reset_hash_idx
  on public.users (password_reset_hash)
  where password_reset_hash is not null;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null,
  description text not null default '',
  price_cents integer not null default 0 check (price_cents >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  digital_file_name text,
  digital_file_path text,
  digital_file_size integer
    check (digital_file_size is null or digital_file_size > 0),
  digital_file_type text,
  type text not null default 'product'
    check (type in ('product', 'service', 'digital')),
  calendar_enabled boolean not null default false,
  duration_minutes integer not null default 60 check (duration_minutes >= 15),
  capacity_per_slot integer not null default 1 check (capacity_per_slot >= 1),
  availability jsonb not null default '{
    "monday": ["morning", "afternoon"],
    "tuesday": ["morning", "afternoon"],
    "wednesday": ["morning", "afternoon"],
    "thursday": ["morning", "afternoon"],
    "friday": ["morning", "afternoon"],
    "saturday": ["morning", "afternoon"],
    "sunday": ["morning", "afternoon"]
  }'::jsonb,
  status text not null default 'active' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products
  add column if not exists availability jsonb not null default '{
    "monday": ["morning", "afternoon"],
    "tuesday": ["morning", "afternoon"],
    "wednesday": ["morning", "afternoon"],
    "thursday": ["morning", "afternoon"],
    "friday": ["morning", "afternoon"],
    "saturday": ["morning", "afternoon"],
    "sunday": ["morning", "afternoon"]
  }'::jsonb,
  add column if not exists digital_file_name text,
  add column if not exists digital_file_path text,
  add column if not exists digital_file_size integer
    check (digital_file_size is null or digital_file_size > 0),
  add column if not exists digital_file_type text;

alter table public.products
  drop constraint if exists products_type_check;
alter table public.products
  add constraint products_type_check
  check (type in ('product', 'service', 'digital'));

create index if not exists products_store_idx on public.products (store_id);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  code text not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  scope text not null default 'store' check (scope in ('store', 'items')),
  product_ids uuid[] not null default '{}',
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses >= 1),
  used_count integer not null default 0 check (used_count >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists coupons_store_code_idx
  on public.coupons (store_id, upper(code));

create index if not exists coupons_store_idx on public.coupons (store_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  total_cents integer not null default 0 check (total_cents >= 0),
  transfer_discount_cents integer not null default 0
    check (transfer_discount_cents >= 0),
  transfer_discount_percent integer not null default 0
    check (transfer_discount_percent >= 0 and transfer_discount_percent <= 100),
  transfer_alias text,
  payment_method text not null default 'mercadopago'
    check (payment_method in ('mercadopago', 'transfer')),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'failed', 'cancelled')),
  mp_preference_id text,
  mp_payment_id text,
  delivery_notes text,
  shipping jsonb,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_store_idx on public.orders (store_id);
create index if not exists orders_store_created_idx
  on public.orders (store_id, created_at desc);
create index if not exists orders_store_status_idx
  on public.orders (store_id, status);

alter table public.orders
  add column if not exists subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  add column if not exists discount_cents integer not null default 0 check (discount_cents >= 0),
  add column if not exists coupon_id uuid references public.coupons (id) on delete set null,
  add column if not exists coupon_code text,
  add column if not exists transfer_discount_cents integer not null default 0
    check (transfer_discount_cents >= 0),
  add column if not exists transfer_discount_percent integer not null default 0
    check (transfer_discount_percent >= 0 and transfer_discount_percent <= 100),
  add column if not exists transfer_alias text,
  add column if not exists payment_method text not null default 'mercadopago'
    check (payment_method in ('mercadopago', 'transfer')),
  add column if not exists shipping jsonb;

update public.orders
  set subtotal_cents = total_cents
  where subtotal_cents = 0 and total_cents > 0;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  reservation_id uuid,
  slot_label text,
  digital_file_name text,
  digital_file_path text,
  digital_file_size integer,
  digital_file_type text
);

alter table public.order_items
  add column if not exists digital_file_name text,
  add column if not exists digital_file_path text,
  add column if not exists digital_file_size integer,
  add column if not exists digital_file_type text;

create index if not exists order_items_order_idx on public.order_items (order_id);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  capacity integer not null default 1 check (capacity >= 1),
  status text not null default 'selected'
    check (status in ('selected', 'confirmed', 'cancelled', 'expired')),
  order_id uuid references public.orders (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists reservations_slot_idx
  on public.reservations (product_id, slot_start);
create index if not exists reservations_store_slot_idx
  on public.reservations (store_id, slot_start);

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  session_id text not null,
  path text not null,
  created_at timestamptz not null default now()
);

create index if not exists visits_store_idx on public.visits (store_id);
create index if not exists visits_store_created_idx
  on public.visits (store_id, created_at);

-- Sesiones persistentes. `id` es el HMAC-SHA256 del token de la cookie:
-- la base nunca guarda el token crudo. Expiran a las 24 horas y se eliminan
-- al cerrar sesión.
create table if not exists public.sessions (
  id text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  email text not null,
  role text not null check (role in ('platform', 'store')),
  store_id uuid references public.stores (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists sessions_user_id_idx
  on public.sessions (user_id);

create index if not exists sessions_expires_at_idx
  on public.sessions (expires_at);

-- Intentos fallidos de login. La clave es un HMAC de email + IP: la tabla no
-- guarda datos personales en claro. `locked_until` bloquea por 2 minutos tras
-- 4 fallos y el cron de retención limpia los registros vencidos.
create table if not exists public.login_attempts (
  key text primary key,
  failures integer not null default 0 check (failures >= 0),
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists login_attempts_updated_at_idx
  on public.login_attempts (updated_at);

-- Supabase Storage: bucket público para fotos de perfil e imágenes de ítems.
-- La carga la hace el servidor con la service role key; la lectura es pública.
insert into storage.buckets (id, name, public)
values ('ditta-images', 'ditta-images', true)
on conflict (id) do update set public = true;
-- Bucket privado para los archivos de productos digitales. La descarga se
-- firma por 60 segundos desde /api/orders/[id]/download/[itemId] solo si el
-- pedido está pagado.
insert into storage.buckets (id, name, public)
values ('ditta-digital', 'ditta-digital', false)
on conflict (id) do update set public = false;

-- Row Level Security: el MVP accede con la service role key desde el servidor.
alter table public.users enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reservations enable row level security;
alter table public.visits enable row level security;
alter table public.sessions enable row level security;
alter table public.login_attempts enable row level security;

-- Privilegios de tabla. Las políticas RLS solas no alcanzan: PostgreSQL exige
-- además el GRANT. El backend usa service_role (omite RLS); el catálogo público
-- necesita SELECT para anon/authenticated.
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant select on public.products to anon, authenticated;

-- `stores` guarda tokens de integración (Mercado Pago e Instagram). Un GRANT
-- de tabla los expondría a cualquiera con la anon key, así que se revoca el
-- SELECT general y se concede solo el catálogo público, columna por columna.
revoke all on public.stores from anon, authenticated;
revoke all on public.sessions from anon, authenticated;
revoke all on public.login_attempts from anon, authenticated;
grant select (
  id,
  slug,
  name,
  profile,
  photo_url,
  address,
  category,
  neighborhood,
  province,
  latitude,
  longitude,
  contact,
  whatsapp,
  email,
  theme_id,
  transfer_alias,
  transfer_discount_percent,
  status,
  plan,
  reserve_on_holidays,
  owner_email,
  delivery_notes,
  created_at,
  updated_at
) on public.stores to anon, authenticated;

alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant all privileges on sequences to service_role;

-- Lectura pública del catálogo de tiendas activas.
drop policy if exists "public read active stores" on public.stores;
create policy "public read active stores"
  on public.stores for select
  using (status = 'active');

drop policy if exists "public read active products" on public.products;
create policy "public read active products"
  on public.products for select
  using (status = 'active');

-- El servidor usa la service role key, que omite RLS.

-- Confirmación atómica de pago: marca el pedido, descuenta stock y confirma turnos.
create or replace function public.ditta_mark_order_paid(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if v_status is null then
    raise exception 'Pedido no encontrado';
  end if;

  if v_status = 'paid' then
    return;
  end if;

  update public.orders
  set status = 'paid', paid_at = now()
  where id = p_order_id;

  update public.products p
  set stock = greatest(0, p.stock - oi.quantity),
      updated_at = now()
  from public.order_items oi
  where oi.order_id = p_order_id
    and p.id = oi.product_id
    and p.type <> 'digital';

  update public.reservations
  set status = 'confirmed'
  where order_id = p_order_id;

  update public.coupons c
  set used_count = c.used_count + 1,
      updated_at = now()
  from public.orders o
  where o.id = p_order_id
    and c.id = o.coupon_id;
end;
$$;

-- Cancelación atómica: marca el pedido como fallido y libera los turnos.
create or replace function public.ditta_mark_order_failed(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if v_status is null then
    raise exception 'Pedido no encontrado';
  end if;

  if v_status = 'paid' then
    return;
  end if;

  update public.orders
  set status = 'failed'
  where id = p_order_id;

  update public.reservations
  set status = 'cancelled'
  where order_id = p_order_id;
end;
$$;

-- Cancelación iniciada por la tienda: libera los turnos sin tocar stock ni cupón.
create or replace function public.ditta_cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if v_status is null then
    raise exception 'Pedido no encontrado';
  end if;

  if v_status = 'paid' then
    return;
  end if;

  update public.orders
  set status = 'cancelled'
  where id = p_order_id;

  update public.reservations
  set status = 'cancelled'
  where order_id = p_order_id;
end;
$$;

-- Solo el backend (service role) puede ejecutar estas funciones.
revoke all on function public.ditta_mark_order_paid(uuid) from public;
revoke all on function public.ditta_mark_order_failed(uuid) from public;
revoke all on function public.ditta_cancel_order(uuid) from public;
grant execute on function public.ditta_mark_order_paid(uuid) to service_role;
grant execute on function public.ditta_mark_order_failed(uuid) to service_role;
grant execute on function public.ditta_cancel_order(uuid) to service_role;
