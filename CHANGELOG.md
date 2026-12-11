# Changelog

Todos los cambios notables de Ditta. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado
usa [SemVer](https://semver.org/lang/es/).

## [Unreleased]

### Added

- **Productos digitales:** el vendedor sube un archivo (PDF, DOC/DOCX,
  XLS/XLSX, PPT/PPTX, CSV, TXT o ZIP de hasta 10 MB) desde `/admin/products`.
  El archivo se guarda en el bucket privado `ditta-digital`; el comprador ve el
  enlace de descarga en el detalle del pedido recién cuando el pago está
  confirmado.
- Descarga protegida en `GET /api/orders/[id]/download/[itemId]`: valida que
  el pedido esté pagado, que el ítem pertenezca al pedido y firma una URL de
  Supabase por 60 segundos (o sirve el archivo local en desarrollo).
- Snapshot del archivo en `order_items` para que la compra siga siendo
  descargable aunque el producto cambie o se archive.
- Badge **Digital** y **Digital · Transferencia** en `/admin/orders` para
  distinguir los pedidos con productos digitales.
- Tests de validación de archivos, reglas de pedido, carrito, mappers y
  esquema (431 en total).
- Migración `20261213_digital_products.sql` con las columnas digitales, el
  bucket privado y la función de pago que no descuenta stock digital.
- **Cron de retención:** `GET /api/cron/prune` limpia sesiones vencidas y
  visitas fuera de retención (`VISIT_RETENTION_DAYS`, default 365) usando la
  capa de datos actual. `vercel.json` lo programa a las 04:00 UTC.
- `CRON_SECRET` con comparación timing-safe; la ruta falla cerrado con 503 si
  el secreto no está cargado y con 401 si el token es incorrecto.
- Tests de `cron` y de la política de retención (autorización, fail-closed,
  corte por días y conteos).

### Changed

- Los productos digitales no manejan stock, calendario ni envío: la cantidad
  se fuerza a 1 y el carrito cotiza envío solo si hay ítems físicos.
- `deleteExpiredSessions` y `deleteVisitsBefore` devuelven el número de filas
  borradas, en JSON y Supabase, para reportar el resultado del cron.
- Documentación de retención, seguridad, producción y despliegue actualizada
  con el cron automático y sus variables de entorno.

## [1.3.0] - 2026-12-10

### Added

- **Dashboard de plataforma (`/tienda-admin`):** métricas agregadas de tiendas
  (activas, premium, suspendidas, nuevas en 30 días), catálogo publicado,
  pedidos pagados/pendientes, facturado, conversión visitas → ventas y
  seguimiento Trial → Premium, sin exponer datos personales de compradores.
- **Embudo de activación:** tiendas registradas, con perfil completo, con
  primer producto publicado y con primera venta.
- **Onboarding “Primeros pasos” en `/admin`:** checklist con progreso para
  completar el perfil, publicar el primer ítem, configurar cobros y conseguir
  la primera venta.
- `getPlatformAnalytics` en la capa de datos (JSON y Supabase) en una sola
  pasada; elimina las consultas N+1 que hacía `/tienda-admin`.
- Tests de autorización cross-tenant, onboarding y métricas de plataforma.
- Scripts `npm run audit`, `verify:supabase`, `prune` y `load:smoke`.
- Documentación de arquitectura, seguridad continua, retención de datos y
  backlog post-lanzamiento (`docs/architecture.md`, `docs/security.md`,
  `docs/data-retention.md`, `docs/post-launch.md`).
- Migración `20261212_analytics_indexes.sql` con índices compuestos para
  pedidos, visitas y reservas por tienda.

### Changed

- Vitest actualizado a 5.x con Vite 8; suite de 383 tests.
- Eliminada la dependencia `zod` (no se usaba).
- PostCSS unificado en 8.5.34 con un override para el árbol de Next.js.

### Security

- `npm audit` sin vulnerabilidades al 2026-12-10.
- Pruebas automatizadas que verifican 401/404 por tienda, ignorancia del
  `storeId` del body, rol `platform` y pertenencia del pedido en el webhook.
- Política de retención con `npm run prune` (dry-run por defecto) para
  sesiones vencidas y visitas antiguas.

## [1.2.0] - 2026-12-09

### Added

- **OAuth de Mercado Pago:** la tienda puede conectar su cuenta desde
  Ajustes con el botón “Conectar con Mercado Pago”, sin pegar un access token.
  El token manual sigue disponible como alternativa.
- Rutas `GET /api/integrations/mercadopago/start`,
  `GET /api/integrations/mercadopago/callback` y
  `POST /api/integrations/mercadopago/disconnect`.
- State de OAuth firmado con HMAC, cookie `httpOnly` de un solo uso y
  validación contra la sesión de la tienda.
- Renovación automática del access token con el refresh token rotativo, con
  deduplicación de refreshes simultáneos.
- Cifrado de los tokens de Mercado Pago en reposo con AES-256-GCM
  (`MP_TOKEN_ENCRYPTION_KEY`).
- Migración `supabase/migrations/20261210_mp_oauth.sql` con los campos
  `mp_refresh_token`, `mp_user_id`, `mp_token_expires_at`, `mp_scope`,
  `mp_connected_at` y `mp_connection_status`.
- Migración `supabase/migrations/20261211_sessions.sql` con la tabla
  `public.sessions` (token hasheado, expiración y revocación).
- Variables de entorno `MP_CLIENT_ID`, `MP_CLIENT_SECRET`, `MP_REDIRECT_URI`,
  `MP_TOKEN_ENCRYPTION_KEY` y `MP_OAUTH_STATE_SECRET`.

### Changed

- Las sesiones ahora son persistentes en `public.sessions`, con token opaco de
  256 bits, duración de 24 horas y hash HMAC-SHA256 en la base. Cerrar sesión
  elimina la fila y revoca el token de inmediato.
- La cookie de sesión mantiene `HttpOnly`, `SameSite=Lax`, `Path=/` y `Secure`
  en producción, con `Max-Age` de 24 horas.
- El checkout, el webhook y la sincronización manual usan el token vigente de
  Mercado Pago, renovándolo antes de vencer.
- Ajustes muestra el estado de la conexión (conectado, reconectar o sin
  conectar) y permite desconectar la cuenta.
- Los tokens manuales nuevos también se guardan cifrados. Los tokens viejos en
  texto plano siguen funcionando.

### Security

- **Aislamiento entre tiendas auditado.** Productos, cupones, pedidos,
  reservas y archivos se resuelven siempre con el `storeId` de la sesión; los
  IDs del body o de la URL nunca eligen la tienda. Un acceso a un recurso ajeno
  responde 404, sin revelar si existe.
- El asistente limita productos y cupones a la tienda de la sesión.
- Los endpoints de `/api/tienda-admin/*` y la sección `/tienda-admin` exigen
  rol `platform` en el servidor; una cookie `store` recibe 401/307.
- El webhook de Mercado Pago verifica que el pedido de `external_reference`
  pertenezca a la tienda indicada en `?store=` antes de marcar el pago.
- Verificado que `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`,
  `MP_CLIENT_SECRET`, `MP_TOKEN_ENCRYPTION_KEY` y `MP_OAUTH_STATE_SECRET` no
  aparecen en el bundle del navegador; ningún componente cliente lee
  `process.env` y Ajustes recibe solo estado enmascarado.
- Detalle y riesgos residuales en `docs/verification.md`.

## [1.1.0] - 2026-12-09

### Added

- **Pedidos (`/admin/orders`):** página dedicada con todos los pedidos de la
  tienda, contadores por estado y filtros (todos, pendientes de transferencia,
  pagados, fallidos y cancelados).
- **Cancelación de transferencias:** botón para cancelar un pedido pendiente
  desde el panel. El pedido pasa a `cancelled` y se liberan sus turnos, sin tocar
  stock ni el uso del cupón.
- RPC `ditta_cancel_order` y migración
  `supabase/migrations/20261209_order_cancel.sql`, aplicada al proyecto Supabase.
- Repositorio de datos: nuevo método `cancelOrder` en los backends JSON y
  Supabase.
- Endpoint `POST /api/orders/[id]/cancel-transfer`.
- Identidad visual: imágenes `ditta_feria_hero.png`, `ditta_introduction.png`,
  `ditta_register.png` y `ditta_perfil.png`; favicon y apple icon.
- Componente `BrandMark` para usar la marca de Ditta de forma consistente en la
  landing, el directorio, los paneles, el login, el registro y las páginas de
  estado.

### Changed

- La landing usa la frase “Ditta te ayuda a tener tu puesto en la feria más
  grande del mundo” y la nueva imagen del hero.
- El tutorial presenta a Ditta antes de los pasos, con texto e imagen propios.
- El CTA de registro incorpora `ditta_register.png` en dos columnas.
- Encabezados, logos y wordmarks usan **Fredoka Bold** de Google Fonts. Los temas
  de cada tienda conservan su tipografía.
- El navbar y todos los espacios de marca usan `ditta_perfil.png` en lugar de la
  inicial “D”.

### Fixed

- Las transferencias pendientes que quedaban fuera de los últimos 15 pedidos de
  la analítica ya se pueden revisar y aprobar desde `/admin/orders`.

## [1.0.2] - 2026-12-08

### Changed

- El formulario de login ya no muestra ni autocompleta las credenciales demo. Las
  cuentas siguen existiendo en la base; solo se quitó el acceso visible desde la
  interfaz.

## [1.0.1] - 2026-12-08

Preparación para producción. Sin cambios de comportamiento para el usuario.

### Added

- `supabase/migrations/20261208_micorreo_shipping.sql`: migración idempotente
  con las columnas de MiCorreo, medidas del paquete y `orders.shipping`.
- `scripts/verify-supabase.mjs`: verifica tablas, columnas, RPC de pago,
  Storage y acceso anónimo; sale con código 1 si algo falta.
- `scripts/set-password.mjs`: rota contraseñas de usuarios en Supabase con el
  mismo hash scrypt de la app.
- `docs/production.md`: estado de Supabase, variables de entorno, pendientes y
  checklist de go-live.

### Changed

- La migración de MiCorreo y envío ya está aplicada en el proyecto Supabase y
  registrada en el historial de migraciones.
- `README.md` y `.env.example` documentan la puesta en producción y la rotación
  de las cuentas demo.

### Fixed

- Las bases creadas antes de 1.0.0 ya pueden guardar configuración de MiCorreo,
  medidas del paquete y el envío de los pedidos sin errores de columna.

## [1.0.0] - 2026-12-08

Primera versión formal del MVP: plataforma multi-tienda completa con asistente
Ditta, pagos, cupones y envíos.

### Added

- **Ditta (asistente):** creación y edición de productos/servicios, precios,
  stock, descripciones, disponibilidad, calendario, temas, cupones y feriados,
  con confirmación y deshacer.
- **Cupones de uso único:** `maxUses = 1`, toggle en `/admin/coupons` y
  detección del pedido “de un solo uso” en Ditta.
- **MiCorreo (Correo Argentino):** configuración por tienda, cotización a
  domicilio y sucursal, selección de agencias, re-cotización en servidor e
  importación del envío al confirmar el pago.
- **Tienda pública:** catálogo, servicios con turnos, carrito, checkout
  invitado, pedido, Instagram y WhatsApp.
- **Landing y directorio:** buscador, filtros por URL, mapa Leaflet y precios.
- **Admin de tienda:** productos, cupones, temas, ajustes y analítica.
- **Plataforma:** alta, suspensión y activación manual de Ditta Pro.
- **Pagos:** Mercado Pago Checkout Pro por tienda, transferencia bancaria,
  pedidos de $0, webhook y pago simulado en demo.
- **Datos:** backend JSON local y Supabase con RLS, grants por columna y
  migraciones incrementales.
- **Imágenes:** subida desde dispositivo o cámara, Supabase Storage y modo local.
- **Versionado:** `package.json`, `src/lib/version.ts`, `CHANGELOG.md` y
  `docs/versioning.md`; versión visible en landing, admin y plataforma.

### Changed

- El asistente pasó a llamarse **Ditta** en toda la app, la documentación y los
  mensajes de API.
- El costo de envío se suma al total después de cupón y descuento por
  transferencia.
- El backend de Supabase solo escribe columnas nuevas cuando cambian, para no
  romper instalaciones sin migrar.

### Fixed

- La edición de perfil ya no falla en bases Supabase sin las columnas de
  MiCorreo.
- El checkout de tiendas sin MiCorreo no envía la columna `orders.shipping`.
- El alta de tiendas no envía columnas de MiCorreo si no se configuran.

### Known limitations

- MiCorreo no se probó contra credenciales reales de Correo Argentino.
- La importación de envíos no tiene reintento automático.
- Ditta Pro se activa manualmente; no hay cobro de suscripción.
- En Supabase hay que aplicar las migraciones de `supabase/schema.sql` para usar
  MiCorreo.

## Historial previo (sin versionar)

Antes de 1.0.0 el proyecto se organizó por etapas documentadas en
`docs/verification.md`:

- **Etapa 1:** MVP base (TASK-DEV-001).
- **Etapa 2:** backend Supabase conmutable.
- **Etapa 3:** ajustes de producto (CR-002).
- **Etapa 4:** cupones, imágenes solo dispositivo, foto asistida y pedidos $0
  (CR-003).
- **Etapa 5:** validación en vivo de Supabase.
- **Etapa 6:** aislamiento de la capa de datos.
- **Etapa 7:** transferencia bancaria.
- **Etapa 8:** endurecimiento de autenticación y configuración.
- **Etapa 9:** landing con directorio, mapa, precios y período de prueba.
- **Etapa 10:** paleta de marca de la landing.
- **Etapa 11:** filtros independientes y Premium manual.
- **Etapa 12:** directorio completo en `/tiendas`.
- **Etapa 13:** Ditta, cupones de uso único y MiCorreo.
