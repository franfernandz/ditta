# Ditta — Puesta en producción

- **Versión de la app:** 1.2.0
- **Última revisión:** 2026-12-09
- **Proyecto Supabase:** `fgjgemvznqfropjrhfcm` (región East US / Ohio)
- **Backend activo:** Supabase
- **Estado de la base:** esquema 1.2 completo y verificado

Este documento baja a tierra qué falta para salir a producción, qué ya está
resuelto del lado de Supabase y qué acciones dependen de credenciales o
decisiones del negocio.

---

## 1. Estado actual de Supabase

### 1.1 Migraciones aplicadas

La migración pendiente de la versión 1.0.0 ya está aplicada:

`supabase/migrations/20261208_micorreo_shipping.sql`

Agrega, de forma idempotente y sin borrar datos:

- `stores.mi_correo_enabled`, `mi_correo_environment`, `mi_correo_customer_id`,
  `mi_correo_user`, `mi_correo_password`, `mi_correo_origin_postal_code`;
- `stores.package_weight_grams`, `package_height_cm`, `package_width_cm`,
  `package_length_cm` con sus validaciones;
- `orders.shipping` (jsonb).

La versión 1.1.0 suma:

`supabase/migrations/20261209_order_cancel.sql`

Agrega la RPC `ditta_cancel_order(p_order_id uuid)`, que pasa un pedido
pendiente a `cancelled` y libera sus turnos sin tocar stock ni el uso del cupón.
Es idempotente y solo la puede ejecutar `service_role`.

La versión 1.2.0 suma:

`supabase/migrations/20261210_mp_oauth.sql`

Agrega a `stores` los campos de OAuth de Mercado Pago:

- `mp_refresh_token`, `mp_user_id`, `mp_token_expires_at`, `mp_scope`,
  `mp_connected_at` y `mp_connection_status`;
- validación `mp_connection_status in ('connected', 'expired', 'revoked')`.

Los tokens se guardan cifrados por la aplicación; la base solo almacena el
texto cifrado. Es idempotente y no modifica datos existentes.

`supabase/migrations/20261211_sessions.sql`

Crea `public.sessions` para las sesiones persistentes:

- `id` es el HMAC-SHA256 del token de la cookie (nunca el token crudo);
- `user_id`, `email`, `role`, `store_id`, `created_at` y `expires_at`;
- RLS activo y acceso revocado para `anon` y `authenticated`; solo `service_role`;
- índices por `user_id` y `expires_at`.

La versión 1.3.0 suma:

`supabase/migrations/20261212_analytics_indexes.sql`

Agrega índices compuestos para las consultas del dashboard y de cada tienda:

- `orders (store_id, created_at desc)` y `orders (store_id, status)`;
- `visits (store_id, created_at)`;
- `reservations (store_id, slot_start)`.

Es idempotente y no modifica datos.

La feature de productos digitales suma:

`supabase/migrations/20261213_digital_products.sql`

- columnas `digital_file_name`, `digital_file_path`, `digital_file_size` y
  `digital_file_type` en `products` y `order_items` (snapshot de la compra);
- tipo de producto `digital` en el `check` de `products.type`;
- bucket privado `ditta-digital` (`public = false`);
- `ditta_mark_order_paid` sin descontar stock de productos digitales.

Se aplicaron con:

```bash
supabase db push --linked
```

Quedó registrada en `supabase_migrations.schema_migrations`, así que futuros
`db push` no la vuelven a ejecutar.

### 1.2 Verificación automática

```bash
node scripts/verify-supabase.mjs
```

Resultado actual: **todo listo**.

| Control | Resultado |
|---|---|
| Tablas `users`, `stores`, `products`, `coupons`, `orders`, `order_items`, `reservations`, `visits`, `sessions` | OK |
| Columnas de MiCorreo, paquete y `orders.shipping` | OK |
| RPC `ditta_mark_order_paid`, `ditta_mark_order_failed` y `ditta_cancel_order` | Disponibles |
| Bucket `ditta-images` | Existe y es público |
| Lectura anónima de `stores` y `products` activos | OK |
| `mp_access_token`, `orders` y `users` para anon | Bloqueados |

El script sale con código 1 si falta algo, así que sirve para CI o para
verificar antes de cada despliegue.

### 1.3 Seguridad de la base

- RLS habilitado en todas las tablas.
- `stores` no tiene `SELECT` de tabla para `anon`: se concede solo la lista de
  columnas públicas. Las credenciales de MiCorreo y los tokens de Mercado Pago
  e Instagram quedan fuera del catálogo público.
- El backend usa la `service role key`, que omite RLS y **nunca** debe
  exponerse al navegador.
- Las funciones de pago son `security definer` y solo las puede ejecutar
  `service_role`.

---

## 2. Variables de entorno para producción

Definir en el hosting (Vercel, Railway, etc.), nunca en el repositorio:

| Variable | Valor en producción | Nota |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública real (`https://ditta.ar` o la del dominio) | **No** usar el túnel de Cloudflare |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://fgjgemvznqfropjrhfcm.supabase.co` | Público |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key del proyecto | Público, protegido por RLS y grants |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key | **Secreto**, solo servidor |
| `DITTA_DATA_BACKEND` | `supabase` | Fuerza el backend |
| `DITTA_DEMO_MODE` | `false` | Evita pagos simulados |
| `MERCADO_PAGO_SANDBOX` | `false` | Usar credenciales reales de cada tienda |
| `MP_CLIENT_ID` | Client ID de la app de plataforma | OAuth opcional |
| `MP_CLIENT_SECRET` | Client Secret de la app | **Secreto**, solo servidor |
| `MP_REDIRECT_URI` | `https://tu-dominio/api/integrations/mercadopago/callback` | Debe coincidir exactamente con Mercado Pago |
| `MP_TOKEN_ENCRYPTION_KEY` | secreto aleatorio de 32+ caracteres | Cifra los tokens en reposo; no rotar sin reconectar tiendas |
| `MP_OAUTH_STATE_SECRET` | secreto aleatorio de 32+ caracteres | Firma el state de OAuth (si falta usa `SESSION_SECRET`) |
| `SESSION_SECRET` | secreto aleatorio de 32+ caracteres | Hashea (HMAC) los tokens de sesión; distinto del de desarrollo |
| `CRON_SECRET` | secreto aleatorio de 32+ caracteres | Autoriza `/api/cron/prune`; sin él la ruta responde 503 |
| `VISIT_RETENTION_DAYS` | `365` (opcional) | Días de retención de visitas anónimas |
| `PLATFORM_ADMIN_*` / `STORE_ADMIN_PASSWORD` | — | Solo afectan al seed JSON local, no a Supabase |

Generar un secreto nuevo:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

> Si `SESSION_SECRET` cambia, las sesiones abiertas se invalidan y hay que
> volver a iniciar sesión. Es lo esperado al rotar el secreto.

> Las sesiones duran 24 horas. Cerrar sesión elimina la fila en `sessions`; una
> cookie copiada deja de servir inmediatamente.

---

## 3. Pendientes antes del go-live

### 3.1 Dominio y URL de la app — obligatorio

Hoy `NEXT_PUBLIC_APP_URL` apunta a un túnel temporal:

```
https://calling-knives-link-perfectly.trycloudflare.com
```

Ese túnel cambia y no es apto para producción. Pasos:

1. Configurar el dominio en el hosting.
2. Actualizar `NEXT_PUBLIC_APP_URL`.
3. Verificar que Mercado Pago use esa URL en `back_urls` y `notification_url`.

### 3.2 Cuentas demo — obligatorio

La base todavía tiene las cuentas del seed con contraseñas conocidas:

| Email | Contraseña actual |
|---|---|
| `admin@ditta.app` | `ditta-admin` |
| `demo@ditta.app` | `ditta-store` |
| `hola@estudioluna.ar` | `ditta-store` |

Rotarlas antes de abrir el sitio:

```bash
node scripts/set-password.mjs admin@ditta.app
node scripts/set-password.mjs demo@ditta.app
node scripts/set-password.mjs hola@estudioluna.ar
```

Si se omite la contraseña, el script genera una aleatoria y la imprime una sola
vez. Guardarla en un gestor de contraseñas.

Además, decidir qué hacer con los datos demo (tiendas `demo` y `estudio-luna`,
productos y pedidos de ejemplo):

- mantenerlos como escaparate, con contraseñas rotadas; o
- suspender las tiendas demo y borrar sus datos antes de abrir.

La app **no tiene todavía** pantalla de “cambiar contraseña” para usuarios. Por
eso el script es la vía soportada. Si se quiere autogestión, es la próxima
feature de autenticación a implementar.

### 3.3 Mercado Pago — obligatorio para cobrar

- Cada tienda carga su propio `mp_access_token` desde `/admin/settings`.
- Usar credenciales de **producción**, no de prueba.
- `MERCADO_PAGO_SANDBOX=false`.
- Probar un pago real de bajo monto y confirmar que el webhook marca el pedido
  como pagado.
- El webhook requiere que `NEXT_PUBLIC_APP_URL` sea pública y estable.

### 3.4 MiCorreo (Correo Argentino) — solo si se ofrece envío

- Cargar por tienda en `/admin/settings`: `customerId`, usuario, contraseña,
  ambiente (`production`), CP de origen y medidas/peso del paquete.
- La integración está implementada según el PDF, pero **no se probó contra la
  API real** porque hacen falta credenciales de comercio.
- Validar una cotización real a domicilio y a sucursal antes de anunciar envíos.
- La importación del envío ocurre al confirmar el pago y no tiene reintento
  automático: si falla, revisar los logs del servidor y reimportar manualmente
  desde MiCorreo.

### 3.5 Datos y respaldo — recomendado

- Activar backups/PITR según el plan de Supabase.
- Exportar un respaldo antes de cargar datos reales:

  ```bash
  supabase db dump --linked -f backup-preproduccion.sql
  ```

- Definir retención de imágenes del bucket `ditta-images`.

### 3.6 Observabilidad — recomendado

- Revisar logs del hosting y de Supabase después del primer pago real.
- Configurar alertas de errores 5xx y de fallos del webhook de Mercado Pago.
- No hay rate limiting en el login: si el sitio queda expuesto, agregarlo es una
  mejora de seguridad prioritaria.

### 3.7 Repositorio y despliegue

- No hay remoto Git configurado; el tag `v1.0.0` es local.
- Configurar el remoto y publicar el código y los tags:

  ```bash
  git remote add origin <url>
  git push -u origin main
  git push origin --tags
  ```

- Elegir hosting con soporte para Next.js 15 (Node 20+).
- Configurar el dominio y HTTPS.

---

## 4. Checklist de go-live

### Base de datos

- [x] Esquema completo (incluidas migraciones de MiCorreo, envío y cancelación)
- [x] RLS, grants por columna y RPC de pago y cancelación
- [x] Bucket `ditta-images` público
- [x] `node scripts/verify-supabase.mjs` sin fallas
- [ ] Backups activados
- [ ] Cuentas demo rotadas o datos demo eliminados

### Configuración

- [ ] Dominio real configurado
- [ ] `NEXT_PUBLIC_APP_URL` con el dominio real
- [ ] `SESSION_SECRET` productivo y distinto al de desarrollo
- [ ] `DITTA_DEMO_MODE=false`
- [ ] `MERCADO_PAGO_SANDBOX=false`
- [ ] Variables `MP_*` cargadas si se usa OAuth de Mercado Pago
- [ ] Redirect URI de Mercado Pago registrada y verificada
- [ ] Variables cargadas solo en el hosting

### Negocio

- [ ] Credenciales de Mercado Pago de producción por tienda
- [ ] Pago real de prueba conciliado
- [ ] Credenciales de MiCorreo por tienda (si hay envíos)
- [ ] Cotización real de MiCorreo validada
- [ ] Tiendas demo suspendidas o rotadas

### Operación

- [ ] Deploy en hosting con Node 20+
- [ ] HTTPS y redirección desde HTTP
- [ ] Logs y alertas revisados tras el primer pago
- [ ] Cron `/api/cron/prune` activo (Vercel Cron 04:00 UTC) y `CRON_SECRET` cargado
- [ ] `npm run load:smoke` ejecutado contra staging
- [ ] Remoto Git y tags publicados

---

## 5. Comandos de referencia

```bash
# Verificar la base contra el esquema de la app
node scripts/verify-supabase.mjs

# Aplicar migraciones pendientes al proyecto vinculado
supabase db push --linked

# Ver el historial de migraciones
supabase db query --linked \
  "select version, name from supabase_migrations.schema_migrations order by version"

# Rotar una contraseña (genera una aleatoria si se omite)
node scripts/set-password.mjs usuario@dominio.com

# Respaldo previo a producción
supabase db dump --linked -f backup-preproduccion.sql

# Calidad antes de desplegar
npx tsc --noEmit
npm test
npm run build
npm run audit

# Retención: dry-run local y ejecución manual del cron
npm run prune
node scripts/prune-data.mjs --apply
curl -fsS -H "Authorization: Bearer $CRON_SECRET" \
  https://tu-dominio/api/cron/prune

# Smoke de carga contra staging
BASE_URL=https://staging.ditta.app CONCURRENCY=10 DURATION=15 npm run load:smoke
```
