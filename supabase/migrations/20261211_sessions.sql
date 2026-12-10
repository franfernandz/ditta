-- Sesiones persistentes con expiración y revocación.
-- El `id` es el HMAC-SHA256 del token que viaja en la cookie, no el token.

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

alter table public.sessions enable row level security;

-- Solo el backend con service_role accede a las sesiones.
revoke all on public.sessions from anon, authenticated;
grant all privileges on public.sessions to service_role;
