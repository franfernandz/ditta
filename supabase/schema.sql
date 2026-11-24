# Ditta — Supabase schema (MVP)

# Ejecutar en el SQL Editor de Supabase.
# La demo local usa `.data/db.json`; este esquema es la base para producción.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null check (role in ('platform', 'store')),
  store_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  profile text not null,
  photo_url text,
  address text not null,
  contact text not null,
  whatsapp text not null,
  email text,
  theme_id text not null default 'original',
  instagram_token text,
  mp_access_token text,
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  owner_email text,
  delivery_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users
  add constraint users_store_id_fkey
  foreign key (store_id) references public.stores (id) on delete set null;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  name text not null,
  description text not null default '',
  price_cents integer not null default 0 check (price_cents >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  type text not null default 'product' check (type in ('product', 'service')),
  calendar_enabled boolean not null default false,
  duration_minutes integer not null default 60 check (duration_minutes >= 15),
  capacity_per_slot integer not null default 1 check (capacity_per_slot >= 1),
  status text not null default 'active' check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_store_idx on public.products (store_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  total_cents integer not null default 0 check (total_cents >= 0),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'paid', 'failed', 'cancelled')),
  mp_preference_id text,
  mp_payment_id text,
  delivery_notes text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists orders_store_idx on public.orders (store_id);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  reservation_id uuid,
  slot_label text
);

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

create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  session_id text not null,
  path text not null,
  created_at timestamptz not null default now()
);

create index if not exists visits_store_idx on public.visits (store_id);

-- Row Level Security: el MVP accede con la service role key desde el servidor.
alter table public.users enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reservations enable row level security;
alter table public.visits enable row level security;

-- Lectura pública del catálogo de tiendas activas.
create policy "public read active stores"
  on public.stores for select
  using (status = 'active');

create policy "public read active products"
  on public.products for select
  using (status = 'active');

-- El servidor usa la service role key, que omite RLS.
