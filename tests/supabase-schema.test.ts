import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const schema = readFileSync("supabase/schema.sql", "utf8");
const seed = readFileSync("supabase/seed.sql", "utf8");

describe("supabase/schema.sql", () => {
  it("usa comentarios SQL válidos", () => {
    expect(schema.trimStart().startsWith("--")).toBe(true);
    expect(schema).not.toMatch(/^#/m);
  });

  it("define las tablas del modelo", () => {
    for (const table of [
      "users",
      "stores",
      "products",
      "coupons",
      "orders",
      "order_items",
      "reservations",
      "visits",
      "sessions",
      "login_attempts",
    ]) {
      expect(schema).toContain(`create table if not exists public.${table}`);
    }
  });

  it("incluye bloqueo de login y recuperación de contraseña", () => {
    expect(schema).toContain("password_reset_hash text");
    expect(schema).toContain("password_reset_expires_at timestamptz");
    expect(schema).toContain("add column if not exists password_reset_hash");
    expect(schema).toContain("users_password_reset_hash_idx");
    expect(schema).toContain("create table if not exists public.login_attempts");
    expect(schema).toContain("key text primary key");
    expect(schema).toContain("failures integer not null default 0");
    expect(schema).toContain("window_started_at timestamptz not null");
    expect(schema).toContain("locked_until timestamptz");
    expect(schema).toContain("login_attempts_updated_at_idx");
    expect(schema).toContain(
      "alter table public.login_attempts enable row level security",
    );
    expect(schema).toContain(
      "revoke all on public.login_attempts from anon, authenticated",
    );
  });

  it("define cupones y descuentos de pedido", () => {
    expect(schema).toContain("discount_type text not null check (discount_type in ('percent', 'fixed'))");
    expect(schema).toContain("scope text not null default 'store' check (scope in ('store', 'items'))");
    expect(schema).toContain("coupons_store_code_idx");
    expect(schema).toContain("add column if not exists subtotal_cents");
    expect(schema).toContain("add column if not exists discount_cents");
    expect(schema).toContain("add column if not exists coupon_id uuid references public.coupons");
    expect(schema).toContain("set used_count = c.used_count + 1");
  });

  it("incluye funciones atómicas para confirmar, fallar y cancelar pagos", () => {
    expect(schema).toContain("create or replace function public.ditta_mark_order_paid");
    expect(schema).toContain("create or replace function public.ditta_mark_order_failed");
    expect(schema).toContain("create or replace function public.ditta_cancel_order");
    expect(schema).toContain("greatest(0, p.stock - oi.quantity)");
    expect(schema).toContain("set status = 'confirmed'");
    expect(schema).toContain("set status = 'cancelled'");
  });

  it("restringe las funciones al service role", () => {
    for (const fn of [
      "ditta_mark_order_paid",
      "ditta_mark_order_failed",
      "ditta_cancel_order",
    ]) {
      expect(schema).toContain(
        `revoke all on function public.${fn}(uuid) from public`,
      );
      expect(schema).toContain(
        `grant execute on function public.${fn}(uuid) to service_role`,
      );
    }
  });

  it("concede privilegios de tabla a service_role y lectura pública al catálogo", () => {
    expect(schema).toContain(
      "grant usage on schema public to anon, authenticated, service_role",
    );
    expect(schema).toContain(
      "grant all privileges on all tables in schema public to service_role",
    );
    expect(schema).toContain(
      "grant select on public.products to anon, authenticated",
    );
    expect(schema).toContain(
      "alter default privileges in schema public",
    );
  });

  it("no expone tokens de integración en el catálogo público", () => {
    expect(schema).toContain(
      "revoke all on public.stores from anon, authenticated",
    );
    expect(schema).toContain("grant select (");
    expect(schema).not.toContain(
      "grant select on public.stores, public.products to anon, authenticated",
    );
    expect(schema).not.toMatch(/grant select \([\s\S]*mp_access_token/);
    expect(schema).not.toMatch(/grant select \([\s\S]*mp_refresh_token/);
    expect(schema).not.toMatch(/grant select \([\s\S]*instagram_token/);
  });

  it("incluye OAuth de Mercado Pago", () => {
    expect(schema).toContain("mp_refresh_token text");
    expect(schema).toContain("mp_user_id text");
    expect(schema).toContain("mp_token_expires_at timestamptz");
    expect(schema).toContain("mp_scope text");
    expect(schema).toContain("mp_connected_at timestamptz");
    expect(schema).toContain("mp_connection_status text");
    expect(schema).toContain("stores_mp_connection_status_check");
    expect(schema).toContain("add column if not exists mp_refresh_token");
  });

  it("incluye alias y descuento para transferencias bancarias", () => {
    expect(schema).toContain("transfer_alias text");
    expect(schema).toContain("transfer_discount_percent integer not null default 0");
    expect(schema).toContain("transfer_discount_cents integer not null default 0");
    expect(schema).toContain(
      "payment_method text not null default 'mercadopago'",
    );
    expect(schema).toContain("check (payment_method in ('mercadopago', 'transfer'))");
    expect(schema).toContain("transfer_alias,");
    expect(schema).toContain("transfer_discount_percent,");
  });

  it("incluye la integración con Correo Argentino", () => {
    expect(schema).toContain("mi_correo_enabled boolean not null default false");
    expect(schema).toContain("mi_correo_environment text not null default 'test'");
    expect(schema).toContain("mi_correo_customer_id text");
    expect(schema).toContain("mi_correo_user text");
    expect(schema).toContain("mi_correo_password text");
    expect(schema).toContain("mi_correo_origin_postal_code text");
    expect(schema).toContain("package_weight_grams integer not null default 1000");
    expect(schema).toContain("package_height_cm integer not null default 20");
    expect(schema).toContain("package_width_cm integer not null default 20");
    expect(schema).toContain("package_length_cm integer not null default 20");
    expect(schema).toContain("add column if not exists mi_correo_enabled");
    expect(schema).toContain("add column if not exists package_weight_grams");
    expect(schema).toContain("shipping jsonb");
    expect(schema).toContain("add column if not exists shipping jsonb");
  });

  it("no expone las credenciales de MiCorreo en el catálogo público", () => {
    expect(schema).not.toMatch(/grant select \([\s\S]*mi_correo_password/);
    expect(schema).not.toMatch(/grant select \([\s\S]*mi_correo_user/);
  });

  it("incluye disponibilidad semanal y feriados con migraciones", () => {
    expect(schema).toContain("reserve_on_holidays boolean not null default true");
    expect(schema).toContain("availability jsonb not null default");
    expect(schema).toContain(
      "add column if not exists reserve_on_holidays boolean not null default true",
    );
    expect(schema).toContain("add column if not exists availability jsonb not null default");
  });

  it("incluye categoría, ubicación y plan para el directorio", () => {
    expect(schema).toContain("category text not null default 'Otros'");
    expect(schema).toContain("neighborhood text not null default ''");
    expect(schema).toContain("province text not null default ''");
    expect(schema).toContain("latitude double precision");
    expect(schema).toContain("longitude double precision");
    expect(schema).toContain("plan text not null default 'trial'");
    expect(schema).toContain(
      "add column if not exists plan text not null default 'pro'",
    );
    expect(schema).toContain("check (plan in ('trial', 'pro'))");
    expect(seed).toContain("'Palermo'");
    expect(seed).toContain("'CABA'");
    expect(seed).toContain("'trial'");
  });

  it("incluye sesiones persistentes con hash y expiración", () => {
    expect(schema).toContain("create table if not exists public.sessions");
    expect(schema).toContain("id text primary key");
    expect(schema).toContain("user_id uuid not null references public.users");
    expect(schema).toContain("expires_at timestamptz not null");
    expect(schema).toContain("sessions_expires_at_idx");
    expect(schema).toContain("alter table public.sessions enable row level security");
    expect(schema).toContain("revoke all on public.sessions from anon, authenticated");
  });

  it("configura el bucket público de imágenes", () => {
    expect(schema).toContain("insert into storage.buckets (id, name, public)");
    expect(schema).toContain("values ('ditta-images', 'ditta-images', true)");
  });

  it("incluye el archivo digital del producto y su snapshot en el pedido", () => {
    expect(schema).toContain("digital_file_name text");
    expect(schema).toContain("digital_file_path text");
    expect(schema).toContain("digital_file_size integer");
    expect(schema).toContain("digital_file_type text");
    expect(schema).toContain("add column if not exists digital_file_path");
    expect(schema).toContain(
      "check (type in ('product', 'service', 'digital'))",
    );
  });

  it("configura el bucket privado de archivos digitales", () => {
    expect(schema).toContain("values ('ditta-digital', 'ditta-digital', false)");
    expect(schema).toContain("on conflict (id) do update set public = false");
  });

  it("no descuenta stock de productos digitales al confirmar el pago", () => {
    expect(schema).toContain("and p.type <> 'digital'");
  });
});

describe("supabase/seed.sql", () => {
  it("incluye tiendas, productos y usuarios demo", () => {
    expect(seed).toContain("insert into public.stores");
    expect(seed).toContain("insert into public.products");
    expect(seed).toContain("insert into public.users");
    expect(seed).toContain("'admin@ditta.app'");
    expect(seed).toContain("'demo@ditta.app'");
  });

  it("genera hashes compatibles con src/lib/auth.ts", () => {
    expect(seed).toContain("digest('ditta::v1::ditta-admin', 'sha256')");
    expect(seed).toContain("digest('ditta::v1::ditta-store', 'sha256')");
  });
});
