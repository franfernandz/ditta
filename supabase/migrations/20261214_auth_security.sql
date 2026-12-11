-- Ditta — seguridad de autenticación
--
-- 1. Bloqueo de login: tras 4 intentos fallidos por email + IP, se bloquea
--    durante 2 minutos. La clave es un HMAC, así que no se guardan el email
--    ni la IP en claro.
-- 2. Recuperación de contraseña: la base guarda solo el HMAC del token y su
--    vencimiento (30 minutos). El token crudo solo viaja en el email.
--
-- Ejecutar en el SQL Editor de Supabase o con `supabase db push`.

alter table public.users
  add column if not exists password_reset_hash text,
  add column if not exists password_reset_expires_at timestamptz;

create unique index if not exists users_password_reset_hash_idx
  on public.users (password_reset_hash)
  where password_reset_hash is not null;

create table if not exists public.login_attempts (
  key text primary key,
  failures integer not null default 0 check (failures >= 0),
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists login_attempts_updated_at_idx
  on public.login_attempts (updated_at);

alter table public.login_attempts enable row level security;

-- El backend usa la service role key; anon/authenticated no tienen acceso.
revoke all on public.login_attempts from anon, authenticated;
grant all privileges on public.login_attempts to service_role;
