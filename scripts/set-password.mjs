#!/usr/bin/env node
/**
 * Cambia la contraseña de un usuario de Ditta en Supabase.
 *
 * Uso:
 *   node scripts/set-password.mjs <email> [nueva-contraseña]
 *
 * Si se omite la contraseña se genera una aleatoria segura y se imprime.
 * El hash usa el mismo formato scrypt que `src/lib/auth.ts`, así que sirve
 * para producir y para rotar las cuentas demo antes de salir a producción.
 *
 * Lee las credenciales de `.env.local` o `.env` (o del entorno).
 */

import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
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

function hashPassword(password) {
  const salt = randomBytes(16).toString("base64url");
  const derived = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt,
    derived.toString("base64url"),
  ].join("$");
}

function generatePassword() {
  // 18 bytes → 24 caracteres base64url; suficiente para una cuenta real.
  return randomBytes(18).toString("base64url");
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const email = process.argv[2]?.trim().toLowerCase();
let password = process.argv[3];

if (!url || !serviceKey) {
  console.error(
    "Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local/.env.",
  );
  process.exit(1);
}
if (!email) {
  console.error("Uso: node scripts/set-password.mjs <email> [nueva-contraseña]");
  process.exit(1);
}

let generated = false;
if (!password) {
  password = generatePassword();
  generated = true;
}
if (password.length < 8) {
  console.error("La contraseña debe tener al menos 8 caracteres.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await admin
  .from("users")
  .update({ password_hash: hashPassword(password) })
  .eq("email", email)
  .select("id,email,role");

if (error) {
  console.error(`No se pudo actualizar: ${error.message}`);
  process.exit(1);
}
if (!data?.length) {
  console.error(`No existe un usuario con email ${email}.`);
  process.exit(1);
}

console.log(`Contraseña actualizada para ${email} (rol ${data[0].role}).`);
if (generated) {
  console.log(`Nueva contraseña generada: ${password}`);
  console.log("Guardala en un gestor de contraseñas; no se vuelve a mostrar.");
}
