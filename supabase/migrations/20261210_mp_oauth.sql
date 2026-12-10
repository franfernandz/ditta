-- Ditta — Migración 2026-12-09
--
-- Agrega los campos de OAuth de Mercado Pago. La conexión manual por access
-- token sigue funcionando como fallback; estos campos solo se completan cuando
-- la tienda autoriza a Ditta desde Mercado Pago.
--
-- Los tokens se guardan cifrados por la aplicación (AES-256-GCM), no en texto
-- plano. Es idempotente: se puede ejecutar las veces que haga falta.
--
-- Aplicar con:
--   supabase db push --linked

begin;

alter table public.stores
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

commit;
