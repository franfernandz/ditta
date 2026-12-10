#!/usr/bin/env node
/**
 * Limpieza de datos por políticas de retención.
 *
 * Uso:
 *   node scripts/prune-data.mjs           # dry-run: informa qué borraría
 *   node scripts/prune-data.mjs --apply   # borra de verdad
 *
 * Reglas (ver docs/data-retention.md):
 *   - sesiones con expires_at vencido;
 *   - visitas con más de VISIT_RETENTION_DAYS días (default 365).
 *
 * No borra pedidos, reservas, productos ni tiendas: son registros comerciales
 * o requieren decisión manual. Funciona con Supabase (service role) o con el
 * backend JSON local (`.data/db.json`).
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";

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

const apply = process.argv.includes("--apply");
const retentionDays = Math.max(
  1,
  Number(process.env.VISIT_RETENTION_DAYS ?? 365) || 365,
);
const now = new Date();
const visitsCutoff = new Date(
  now.getTime() - retentionDays * 24 * 60 * 60 * 1000,
).toISOString();

console.log(
  `Retención: sesiones vencidas y visitas anteriores a ${visitsCutoff} (${retentionDays} días).`,
);
console.log(apply ? "Modo: aplicar cambios." : "Modo: dry-run (usá --apply para borrar).");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (url && serviceKey) {
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [sessions, visits] = await Promise.all([
    db
      .from("sessions")
      .select("*", { count: "exact", head: true })
      .lt("expires_at", now.toISOString()),
    db
      .from("visits")
      .select("*", { count: "exact", head: true })
      .lt("created_at", visitsCutoff),
  ]);

  if (sessions.error) throw sessions.error;
  if (visits.error) throw visits.error;

  console.log(`Sesiones vencidas: ${sessions.count ?? 0}`);
  console.log(`Visitas fuera de retención: ${visits.count ?? 0}`);

  if (apply) {
    const [deletedSessions, deletedVisits] = await Promise.all([
      db
        .from("sessions")
        .delete()
        .lt("expires_at", now.toISOString()),
      db.from("visits").delete().lt("created_at", visitsCutoff),
    ]);
    if (deletedSessions.error) throw deletedSessions.error;
    if (deletedVisits.error) throw deletedVisits.error;
    console.log("Listo: datos fuera de retención eliminados.");
  }
} else {
  const dbPath = ".data/db.json";
  if (!existsSync(dbPath)) {
    console.error(
      "No hay Supabase configurado ni .data/db.json. Nada para limpiar.",
    );
    process.exit(1);
  }

  const parsed = JSON.parse(readFileSync(dbPath, "utf8"));
  const sessions = (parsed.sessions ?? []).filter(
    (session) => new Date(session.expiresAt).getTime() <= now.getTime(),
  );
  const visits = (parsed.visits ?? []).filter(
    (visit) => new Date(visit.createdAt).getTime() < new Date(visitsCutoff).getTime(),
  );

  console.log(`Sesiones vencidas: ${sessions.length}`);
  console.log(`Visitas fuera de retención: ${visits.length}`);

  if (apply) {
    parsed.sessions = (parsed.sessions ?? []).filter(
      (session) => new Date(session.expiresAt).getTime() > now.getTime(),
    );
    parsed.visits = (parsed.visits ?? []).filter(
      (visit) =>
        new Date(visit.createdAt).getTime() >= new Date(visitsCutoff).getTime(),
    );
    writeFileSync(dbPath, JSON.stringify(parsed, null, 2), "utf8");
    console.log("Listo: datos fuera de retención eliminados.");
  }
}
