# Seguridad continua

Este documento es el runbook de mantenimiento. La auditoría de aislamiento y
los riesgos residuales están en `docs/verification.md`.

## Controles vigentes

- **Sesiones:** token opaco de 256 bits en cookie `HttpOnly`, `SameSite=Lax`,
  `Secure` en producción y 24 h de vigencia. La base guarda solo el HMAC-SHA256
  y `logout` elimina la fila.
- **Autorización:** cada operación de tienda resuelve el recurso y compara su
  `storeId` con el de la sesión. Los IDs del body o de la URL nunca eligen la
  tienda. Los recursos ajenos responden 404.
- **Plataforma:** `/api/tienda-admin/*` y `/tienda-admin` exigen rol `platform`
  validado en el servidor.
- **Secretos:** `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`,
  `MP_CLIENT_SECRET`, `MP_TOKEN_ENCRYPTION_KEY`, `MP_OAUTH_STATE_SECRET` y
  `CRON_SECRET` solo se leen en módulos de servidor. Ningún componente
  `"use client"` usa
  `process.env`. `.env*` está fuera de Git salvo `.env.example`.
- **Webhooks:** el de Mercado Pago verifica que el pedido de
  `external_reference` pertenezca a la tienda del query string antes de marcar
  pagos.
- **Base de datos:** RLS activo; el acceso es con service role desde el
  servidor. `scripts/verify-supabase.mjs` comprueba que anon no lea tablas
  sensibles.
- **Uploads:** el servidor valida tipo y tamaño; las imágenes se leen desde un
  bucket público sin datos sensibles.

## Pruebas automatizadas

| Comando | Qué cubre |
|---|---|
| `npm test` | Regresión completa (dominio, datos, sesiones, OAuth, autorización) |
| `npm run audit` | Dependencias con vulnerabilidades high/critical |
| `npm run verify:supabase` | Esquema, RPC, Storage y bloqueo de anon |
| `npm run load:smoke` | Smoke de carga contra staging |

`tests/authorization.test.ts` prueba en el servidor, con sesiones simuladas:

- 401 sin sesión o con rol incorrecto;
- 404 al editar/borrar productos, cupones y pedidos de otra tienda;
- que `storeId` del body se ignore al crear productos;
- que `PATCH /api/store` solo afecte la tienda de la sesión;
- que plataforma exija rol `platform`;
- que el webhook ignore pagos de pedidos ajenos.

## Cadencia

| Tarea | Frecuencia | Responsable |
|---|---|---|
| `npm run audit` + `npm outdated` | Mensual | Desarrollo |
| Actualizar parches/minors | Mensual | Desarrollo |
| Revisar Next.js major | Cada 6 meses o ante CVE | Desarrollo |
| Rotar contraseñas demo/plataforma | Antes de producción y ante sospecha | Operación |
| Revisar accesos de Supabase/Vercel | Trimestral | Operación |
| Ejecutar `load:smoke` en staging | Antes de releases grandes | Desarrollo |
| Prune de retención (`/api/cron/prune`) | Diario (Vercel Cron 04:00 UTC) | Operación |
| Auditoría externa | Cuando escala/negocio lo justifique | Dirección |

Estado de dependencias al 2026-12-10: `npm audit` sin vulnerabilidades.
Vitest se actualizó a 5.x, se eliminó `zod` (sin uso) y se unificó PostCSS
8.5.34 con un override. Next.js 16 queda para una ventana planificada: es un
salto major y no bloquea el lanzamiento.

## Revisión de permisos

Checklist trimestral:

- [ ] Ningún secreto nuevo quedó en `.env.example` ni en el bundle.
- [ ] Rutas nuevas de tienda usan `getSession()` + comparación de `storeId`.
- [ ] Rutas nuevas de plataforma exigen `role === "platform"`.
- [ ] Webhooks nuevos validan la entidad contra la tienda correcta.
- [ ] `scripts/verify-supabase.mjs` sigue pasando (anon bloqueado).
- [ ] Usuarios/roles dados de baja en Supabase y Vercel.
- [ ] Contraseñas por defecto rotadas.

## Retención y datos

Ver `docs/data-retention.md`. El script `npm run prune` (dry-run por defecto)
elimina sesiones vencidas y visitas fuera de retención. En producción el cron
`/api/cron/prune` hace la misma limpieza a diario; exige `CRON_SECRET` con
comparación timing-safe y falla cerrado (503) si el secreto no está cargado.

## Riesgos residuales

Los riesgos aceptados del MVP están listados en `docs/verification.md`
(sync público por UUID, `pay` solo demo, uploads globales, visits sin auth,
webhook sin comparar importe, página de pedido con UUID, falta de rate limiting
y contraseñas demo a rotar).
