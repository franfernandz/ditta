#!/usr/bin/env node
/**
 * Verifica que una base Supabase de Ditta esté lista para producción.
 *
 * Uso:
 *   node scripts/verify-supabase.mjs
 *
 * Lee las credenciales de `.env.local` o `.env` (o del entorno) y comprueba:
 *   - tablas y columnas esperadas (incluidas las de MiCorreo y shipping);
 *   - RPC de pago disponibles;
 *   - bucket de imágenes público;
 *   - que anon no pueda leer tokens, pedidos, sesiones ni usuarios.
 *
 * Sale con código 1 si algo esencial falla, para poder usarlo en CI.
 */

import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] !== undefined) continue;
    let value = raw.trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!url || !serviceKey) {
  console.error(
    "Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local/.env.",
  );
  process.exit(1);
}

const service = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anon = anonKey
  ? createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const EXPECTED = {
  users: [
    "id",
    "email",
    "name",
    "password_hash",
    "role",
    "store_id",
    "created_at",
  ],
  stores: [
    "id",
    "slug",
    "name",
    "profile",
    "photo_url",
    "address",
    "category",
    "neighborhood",
    "province",
    "latitude",
    "longitude",
    "contact",
    "whatsapp",
    "email",
    "theme_id",
    "instagram_token",
    "mp_access_token",
    "mp_refresh_token",
    "mp_user_id",
    "mp_token_expires_at",
    "mp_scope",
    "mp_connected_at",
    "mp_connection_status",
    "transfer_alias",
    "transfer_discount_percent",
    "status",
    "plan",
    "reserve_on_holidays",
    "owner_email",
    "delivery_notes",
    "mi_correo_enabled",
    "mi_correo_environment",
    "mi_correo_customer_id",
    "mi_correo_user",
    "mi_correo_password",
    "mi_correo_origin_postal_code",
    "package_weight_grams",
    "package_height_cm",
    "package_width_cm",
    "package_length_cm",
    "created_at",
    "updated_at",
  ],
  products: [
    "id",
    "store_id",
    "name",
    "description",
    "price_cents",
    "stock",
    "image_url",
    "type",
    "calendar_enabled",
    "duration_minutes",
    "capacity_per_slot",
    "availability",
    "status",
    "created_at",
    "updated_at",
  ],
  coupons: [
    "id",
    "store_id",
    "code",
    "discount_type",
    "discount_value",
    "scope",
    "product_ids",
    "expires_at",
    "max_uses",
    "used_count",
    "active",
    "created_at",
    "updated_at",
  ],
  orders: [
    "id",
    "store_id",
    "customer_name",
    "customer_email",
    "customer_phone",
    "total_cents",
    "subtotal_cents",
    "discount_cents",
    "coupon_id",
    "coupon_code",
    "transfer_discount_cents",
    "transfer_discount_percent",
    "transfer_alias",
    "payment_method",
    "status",
    "mp_preference_id",
    "mp_payment_id",
    "delivery_notes",
    "shipping",
    "created_at",
    "paid_at",
  ],
  order_items: [
    "id",
    "order_id",
    "product_id",
    "name",
    "quantity",
    "unit_price_cents",
    "reservation_id",
    "slot_label",
  ],
  reservations: [
    "id",
    "store_id",
    "product_id",
    "slot_start",
    "slot_end",
    "capacity",
    "status",
    "order_id",
    "created_at",
  ],
  visits: ["id", "store_id", "session_id", "path", "created_at"],
  sessions: [
    "id",
    "user_id",
    "email",
    "role",
    "store_id",
    "created_at",
    "expires_at",
  ],
};

const failures = [];
const warnings = [];

function pass(message) {
  console.log(`  ✓ ${message}`);
}
function fail(message) {
  console.log(`  ✗ ${message}`);
  failures.push(message);
}
function warn(message) {
  console.log(`  ! ${message}`);
  warnings.push(message);
}

console.log(`\n== Ditta · verificación de Supabase ==\n${url}\n`);

console.log("Tablas y columnas");
for (const [table, expected] of Object.entries(EXPECTED)) {
  // Se seleccionan las columnas esperadas: PostgREST valida el nombre aunque la
  // tabla esté vacía, algo que `select("*")` no permite comprobar.
  const { error } = await service
    .from(table)
    .select(expected.join(", "))
    .limit(1);

  if (error) {
    fail(`${table}: ${error.code ?? ""} ${error.message}`);
  } else {
    pass(`${table}: OK`);
  }
}

console.log("\nRPC de pago");
const fakeId = "00000000-0000-4000-8000-000000000000";
for (const fn of [
  "ditta_mark_order_paid",
  "ditta_mark_order_failed",
  "ditta_cancel_order",
]) {
  const { error } = await service.rpc(fn, { p_order_id: fakeId });
  // Con un ID inexistente la función debe responder P0001 "Pedido no encontrado".
  if (error?.code === "P0001") {
    pass(`${fn}: disponible`);
  } else if (error) {
    fail(`${fn}: ${error.code ?? ""} ${error.message}`);
  } else {
    warn(`${fn}: respondió sin error con un ID falso (revisar)`);
  }
}

console.log("\nStorage");
{
  const { data: buckets, error } = await service.storage.listBuckets();
  if (error) {
    fail(`listBuckets: ${error.message}`);
  } else {
    const bucket = buckets?.find((item) => item.name === "ditta-images");
    if (!bucket) fail("falta el bucket ditta-images");
    else if (!bucket.public) fail("ditta-images no es público");
    else pass("bucket ditta-images público");
  }
}

console.log("\nAcceso anónimo");
if (!anon) {
  warn("sin NEXT_PUBLIC_SUPABASE_ANON_KEY; no se pudo probar el acceso anónimo");
} else {
  let result = await anon.from("stores").select("id,name,slug").limit(3);
  if (result.error) fail(`lectura pública de stores: ${result.error.message}`);
  else pass(`lectura pública de stores (${result.data?.length ?? 0} filas)`);

  result = await anon.from("products").select("id,name").limit(3);
  if (result.error) fail(`lectura pública de products: ${result.error.message}`);
  else pass(`lectura pública de products (${result.data?.length ?? 0} filas)`);

  result = await anon.from("stores").select("mp_access_token").limit(1);
  if (result.error) pass("tokens de stores bloqueados para anon");
  else fail("mp_access_token es legible con la anon key");

  result = await anon.from("stores").select("mp_refresh_token").limit(1);
  if (result.error) pass("refresh tokens de stores bloqueados para anon");
  else fail("mp_refresh_token es legible con la anon key");

  result = await anon.from("orders").select("id").limit(1);
  if (result.error) pass("orders bloqueados para anon");
  else fail("orders es legible con la anon key");

  result = await anon.from("users").select("email").limit(1);
  if (result.error) pass("users bloqueados para anon");
  else fail("users es legible con la anon key");

  result = await anon.from("sessions").select("id").limit(1);
  if (result.error) pass("sessions bloqueados para anon");
  else fail("sessions es legible con la anon key");
}

console.log("\n== Resultado ==");
if (warnings.length) {
  console.log(`${warnings.length} advertencia(s) para revisar.`);
}
if (failures.length) {
  console.log(`${failures.length} verificación(es) fallaron.`);
  process.exit(1);
}
console.log("Todo listo: la base Supabase cumple el esquema esperado por Ditta.");
