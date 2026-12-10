#!/usr/bin/env node
/**
 * Prueba de carga progresiva sin dependencias.
 *
 * Uso (siempre contra un entorno de staging, no producción en horario pico):
 *   BASE_URL=https://staging.ditta.app CONCURRENCY=10 DURATION=15 npm run load:smoke
 *
 * Variables:
 *   BASE_URL    default http://localhost:3000
 *   PATHS       default "/,/tiendas" (separadas por coma)
 *   CONCURRENCY default 5
 *   DURATION    segundos, default 10
 *
 * Reporta requests, errores, RPS y latencias p50/p95/p99. No reemplaza a k6
 * o Artillery: es un smoke test para detectar regresiones gruesas.
 */

const baseUrl = (process.env.BASE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const paths = (process.env.PATHS ?? "/,/tiendas")
  .split(",")
  .map((path) => path.trim())
  .filter(Boolean);
const concurrency = Math.max(1, Number(process.env.CONCURRENCY ?? 5) || 5);
const durationSeconds = Math.max(
  1,
  Number(process.env.DURATION ?? 10) || 10,
);

const durations = [];
const statuses = new Map();
let requests = 0;
let errors = 0;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(
    sorted.length - 1,
    Math.floor((p / 100) * sorted.length),
  );
  return sorted[index];
}

async function worker(deadline) {
  let index = 0;
  while (Date.now() < deadline) {
    const path = paths[index % paths.length];
    index += 1;
    const started = performance.now();
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        redirect: "manual",
        headers: { "User-Agent": "ditta-load-smoke" },
      });
      const elapsed = performance.now() - started;
      durations.push(elapsed);
      requests += 1;
      const key = `${path} ${response.status}`;
      statuses.set(key, (statuses.get(key) ?? 0) + 1);
      if (response.status >= 500) errors += 1;
      await response.arrayBuffer();
    } catch {
      durations.push(performance.now() - started);
      requests += 1;
      errors += 1;
      statuses.set(`${path} error`, (statuses.get(`${path} error`) ?? 0) + 1);
    }
  }
}

console.log(
  `Carga: ${baseUrl} · ${concurrency} workers · ${durationSeconds}s · rutas ${paths.join(", ")}`,
);

const deadline = Date.now() + durationSeconds * 1000;
await Promise.all(
  Array.from({ length: concurrency }, () => worker(deadline)),
);

const sorted = [...durations].sort((a, b) => a - b);
const totalSeconds = durationSeconds;

console.log("");
console.log(`Requests: ${requests} · errores 5xx/red: ${errors}`);
console.log(`RPS aproximado: ${(requests / totalSeconds).toFixed(1)}`);
console.log(
  `Latencia ms — p50: ${percentile(sorted, 50).toFixed(0)} · p95: ${percentile(sorted, 95).toFixed(0)} · p99: ${percentile(sorted, 99).toFixed(0)}`,
);
console.log("Estado por ruta:");
for (const [key, count] of [...statuses.entries()].sort()) {
  console.log(`  ${key}: ${count}`);
}

if (errors > 0) process.exitCode = 1;
