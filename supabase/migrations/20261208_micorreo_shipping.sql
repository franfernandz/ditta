-- Ditta — Migración 2026-12-08
--
-- Agrega a una base Supabase existente las columnas que introdujo la versión
-- 1.0.0: MiCorreo, medidas del paquete y envío del pedido.
--
-- Es idempotente: se puede ejecutar las veces que haga falta. No borra datos.
--
-- Cómo aplicarla:
--   1. Supabase Dashboard → SQL Editor → New query → pegar y ejecutar.
--   2. O con la CLI: supabase db execute --file supabase/migrations/20261208_micorreo_shipping.sql
--
-- Verificación posterior:
--   node scripts/verify-supabase.mjs

begin;

-- ── Tienda: configuración de MiCorreo y paquete ────────────────────────────
alter table public.stores
  add column if not exists mi_correo_enabled boolean not null default false,
  add column if not exists mi_correo_environment text not null default 'test',
  add column if not exists mi_correo_customer_id text,
  add column if not exists mi_correo_user text,
  add column if not exists mi_correo_password text,
  add column if not exists mi_correo_origin_postal_code text,
  add column if not exists package_weight_grams integer not null default 1000,
  add column if not exists package_height_cm integer not null default 20,
  add column if not exists package_width_cm integer not null default 20,
  add column if not exists package_length_cm integer not null default 20;

-- Validaciones. Se recrean para que la migración sea re-ejecutable.
alter table public.stores
  drop constraint if exists stores_mi_correo_environment_check;
alter table public.stores
  add constraint stores_mi_correo_environment_check
  check (mi_correo_environment in ('test', 'production'));

alter table public.stores
  drop constraint if exists stores_package_weight_grams_check;
alter table public.stores
  add constraint stores_package_weight_grams_check
  check (package_weight_grams > 0);

alter table public.stores
  drop constraint if exists stores_package_height_cm_check;
alter table public.stores
  add constraint stores_package_height_cm_check
  check (package_height_cm > 0);

alter table public.stores
  drop constraint if exists stores_package_width_cm_check;
alter table public.stores
  add constraint stores_package_width_cm_check
  check (package_width_cm > 0);

alter table public.stores
  drop constraint if exists stores_package_length_cm_check;
alter table public.stores
  add constraint stores_package_length_cm_check
  check (package_length_cm > 0);

-- ── Pedido: envío cotizado e importado ─────────────────────────────────────
alter table public.orders
  add column if not exists shipping jsonb;

commit;

-- Nota: las columnas nuevas de `stores` NO se conceden a anon/authenticated.
-- `mi_correo_user` y `mi_correo_password` son credenciales y solo las lee el
-- backend con la service role key. El catálogo público sigue usando la lista
-- de columnas explícita de `supabase/schema.sql`.
