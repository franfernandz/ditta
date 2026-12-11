# Verificación — Ditta MVP

Este documento registra las verificaciones por etapa: TASK-DEV-001 (MVP base),
TASK-DEV-002 (backend Supabase), CR-002 (ajustes de producto), CR-003
(cupones, imágenes solo por dispositivo, foto asistida y pedidos gratuitos),
transferencia bancaria, endurecimiento de autenticación y configuración, y la
landing con directorio, mapa, precios y período de prueba.

Fecha: 2026-11-24 (UTC)
Entorno: macOS, Node v22.18.0, npm 10.9.3

## Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 10 archivos, 85 tests, 0 fallos |
| `npm run build` | Compilado, 18 rutas, sin errores |

## Prueba de humo (servidor real, puerto 3100)

| Verificación | Resultado |
|---|---|
| `/`, `/demo`, `/login`, `/register` | 200 |
| `/demo/p/prod-taza` y `/demo/p/prod-consultoria` | 200 |
| Contenido de la tienda demo | Muestra “Ditta Demo” |
| `POST /api/visits` | `{"ok":true}` |
| `GET /api/slots?productId=prod-consultoria&date=2030-01-02` | 9 franjas GMT-3, disponibles |
| `POST /api/checkout` (modo demo) | Crea pedido y devuelve `orderId` |
| `/demo/order/[orderId]` | 200 |
| Login de tienda y `/admin` | Redirige a `/admin`, 200 |
| Asistente (visitas y ventas) | Devuelve propuesta `analytics` con métricas |
| Login de plataforma y `/platform` | Redirige a `/platform`, 200 |
| `/platform` sin sesión | 307 hacia login |
| Alta de tienda con 2 productos iniciales | Crea tienda, sesión y ambos productos |
| Asistente: cambiar descripción | Propone y aplica el cambio; se refleja en el catálogo |

## Checkpoints

| Commit | Etapa |
|---|---|
| `a66c853` | Línea base recuperada tras el corte |
| `f8350a8` | Suite inicial de 74 tests + configuración Vitest |
| `86775c3` | Documentación, `.env.example` y smoke test |
| `7d731d0` | Asistente: edición de descripciones (+4 tests) |
| `28a0e6c` | Alta de tienda con primeros productos (+7 tests) |
| `a07b4e3` | Verificación final de TASK-DEV-001 (85 tests) |
| `daf9516` | Backend Supabase conmutable, mappers, RPC y tests (109) |
| `da81632` | CR-002: activación automática, tienda-admin, temas, calendario, asistente e imágenes (152 tests) |

## Etapa 2 — Backend Supabase conmutable

Fecha: 2026-11-24 (UTC)

### Cambios

- `src/lib/data/db.ts` selecciona backend una sola vez: Supabase si existen
  `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, JSON en caso contrario.
- `DITTA_DATA_BACKEND=json|supabase` permite forzar el backend.
- `json-db.ts` conserva la persistencia local; `supabase-db.ts` implementa la misma
  interfaz sobre `@supabase/supabase-js` (en la Etapa 6 se dividió en
  `src/lib/data/supabase/`).
- `supabase-mappers.ts` convierte entre `snake_case` y las entidades del dominio.
- `supabase/schema.sql` define tablas, RLS y las funciones atómicas
  `ditta_mark_order_paid`, `ditta_mark_order_failed` y `ditta_cancel_order`.
- `supabase/seed.sql` incluye usuarios demo con hashes compatibles con `src/lib/auth.ts`.
- `.smoke-*` quedó ignorado por Git.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 13 archivos, 109 tests, 0 fallos |
| `npm run build` | Compilado, 18 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| Modo JSON: `/demo`, login de tienda y `/admin` | 200 |
| Modo JSON: checkout demo | Devuelve `orderId` y `demo:true` |
| `DITTA_DATA_BACKEND=supabase` sin credenciales | 500 con mensaje explícito de configuración |
| Tests de mappers | 12 casos |
| Tests de selección de backend | 6 casos |
| Tests estáticos del esquema y seed | 6 casos |

## Etapa 3 — Ajustes de producto CR-002

Fecha: 2026-11-27 (local) / 2026-11-28 (UTC)
Alcance: ítems CR-002.1 a CR-002.6 sobre PC-002 v3 y DC-001 v2.

### Cambios

- **Activación automática (CR-002.1):** el alta de tienda deja `status = active` y
  publica el slug sin aprobación manual. El panel de plataforma se movió a
  `/tienda-admin`; `/platform` y sus subrutas redirigen con 307 y `tienda-admin`
  quedó como slug reservado.
- **Instagram oculto (CR-002.2):** la landing y el admin ya no muestran el bloque ni
  la configuración del token. El código de integración y los datos existentes se
  conservan.
- **Contraste de temas (CR-002.3):** se corrigió el texto del header en Luxury y se
  agregaron verificaciones de contraste WCAG (4.5:1 texto normal, 3:1 texto grande).
- **Disponibilidad de servicios (CR-002.4):** cada servicio define, por día, una o
  más franjas fijas en GMT-3 (mañana 07:00–12:00, tarde 12:00–19:00, noche
  19:00–00:00 del día siguiente). La API y el selector solo ofrecen días y franjas
  habilitados; se contempla el cruce de medianoche y la duración del servicio. La
  tienda define si reserva en feriados nacionales argentinos.
- **Asistente (CR-002.5):** reconoce altas, modificaciones y bajas lógicas
  (archivado), pide los datos faltantes en lugar de asumir ceros, muestra un resumen
  antes de aplicar y permite deshacer la última acción.
- **Imágenes desde el dispositivo (CR-002.6):** alta y edición de tienda, productos
  y servicios aceptan JPG, JPEG, PNG o AVIF de hasta 50 MB, con vista previa,
  reemplazo y opción de quitar. En producción usa Supabase Storage
  (`ditta-images`); en la demo local guarda en `.data/uploads` y sirve por
  `/api/uploads/[name]`. Se conserva la carga por URL.

### Módulos nuevos

- `src/lib/availability.ts`, `src/lib/holidays.ts`, `src/lib/images.ts`,
  `src/lib/storage.ts`
- `src/app/api/uploads/route.ts`, `src/app/api/uploads/[name]/route.ts`
- `src/components/admin/image-uploader.tsx`
- `src/app/platform/[[...rest]]/page.tsx` (redirección heredada)

### Persistencia

- `supabase/schema.sql` agrega `availability` y `reserve_on_holidays` con
  `add column if not exists`, además del bucket público `ditta-images`.
- El backend JSON guarda los mismos campos y las imágenes locales.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 15 archivos, 152 tests, 0 fallos |
| `npm run build` | Compilado, 34 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| `/`, `/demo`, `/login`, `/register`, `/demo/p/prod-consultoria` | 200 |
| `/platform` | 307 hacia `/tienda-admin` |
| `/platform/new` | 307 hacia `/tienda-admin/new` |
| `/tienda-admin` sin sesión | 307 hacia `/login?next=/tienda-admin` |
| `GET /api/slots?productId=prod-consultoria&date=2026-12-02` | Franjas en GMT-3 según disponibilidad |
| `GET /api/slots` en feriado (2026-12-25) | Devuelve franjas porque la tienda acepta feriados por defecto |
| Login de tienda | `{"redirect":"/admin"}` |
| `POST /api/uploads` con PNG válido | Devuelve `url`; `GET` responde 200 `image/png` |
| `POST /api/uploads` con archivo no permitido | 400 con mensaje de formato |
| Tests de feriados e imágenes | 13 casos nuevos |

### Checkpoint

`da81632` — CR-002: activación automática, tienda-admin, temas, calendario,
asistente e imágenes (2026-11-28T01:53:56Z). Registrado también en
`CHECKPOINTS.md`.

## Etapa 4 — Cupones, imágenes solo dispositivo, foto asistida y pedidos $0 (CR-003)

Fecha: 2026-11-30 (local) / 2026-12-01 (UTC)
Alcance: ítems CR-003.1 a CR-003.4 sobre PC-002 v4 y DC-001 v3.

### Cambios

- **Imágenes solo desde el dispositivo (CR-003.1):** se eliminó el campo de URL de
  todas las pantallas (productos, servicios, perfil, ajustes y alta de plataforma).
  El uploader acepta archivo o cámara, mantiene vista previa, reemplazo y opción de
  quitar; las URLs existentes se siguen mostrando.
- **Foto asistida (CR-003.2):** al crear un producto o servicio, el asistente
  responde con `askForImage` y el chat muestra opciones para tomar una foto, elegir
  un archivo u omitir. Si la subida falla, el ítem creado se conserva y se puede
  reintentar. La foto se guarda con `PATCH /api/products/[id]`.
- **Cupones (CR-003.3):** nueva entidad `Coupon` con código único por tienda,
  descuento porcentual o monto fijo en ARS, alcance a toda la tienda o a ítems
  específicos, vencimiento y límite de usos. El asistente crea, lista, desactiva y
  reactiva cupones. `/admin/coupons` los muestra y permite activarlos o
  desactivarlos. El checkout valida en el servidor con
  `POST /api/coupons/validate`, muestra subtotal, descuento y total, y usa un solo
  cupón por pedido.
- **Pedidos $0 (CR-003.4):** el asistente acepta “gratis”, “gratuito” o “precio 0”.
  Si el total queda en $0, `POST /api/checkout` confirma el pedido sin Mercado Pago,
  lo marca pagado, descuenta stock, confirma turnos e incrementa el uso del cupón.
  La página del pedido muestra el detalle y la confirmación gratuita.

### Módulos nuevos

- `src/lib/coupons.ts`
- `src/app/api/coupons/validate/route.ts`, `src/app/api/coupons/[id]/route.ts`
- `src/app/admin/coupons/page.tsx`, `src/components/admin/coupon-manager.tsx`
- `PhotoPrompt` dentro de `src/components/admin/assistant-chat.tsx`

### Persistencia

- `supabase/schema.sql` agrega la tabla `coupons`, el índice único por tienda y
  código, las columnas `subtotal_cents`, `discount_cents`, `coupon_id` y
  `coupon_code` en `orders`, las políticas RLS y el incremento de `used_count` en
  `ditta_mark_order_paid`.
- `supabase/seed.sql` incluye el cupón demo `BIENVENIDA10`.
- El backend JSON implementa la misma interfaz y el seed local crea el cupón demo y
  pedidos con subtotal.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 16 archivos, 179 tests, 0 fallos |
| `npm run build` | Compilado, 37 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| `/`, `/demo`, `/login`, `/register`, `/demo/p/prod-taza`, `/demo/checkout`, `/admin/coupons` | 200 |
| Cupón `BIENVENIDA` sobre `prod-taza` | 10%, descuento $850, total $7.650 |
| Cupón inexistente | 404 con mensaje claro |
| Login de tienda | `{"redirect":"/admin"}` |
| Alta de producto a $0 y checkout | `{"orderId":"…","free":true}` |
| Estado del pedido gratuito | `{"status":"paid"}` y página de pedido 200 |
| Asistente: crear cupón `QA2026` 20% / 3 usos | Propuesta y aplicación correctas; aparece en “Ver cupones” |
| Asistente: crear producto “gratis” | Propuesta con `priceCents: 0` |
| Restauración de `.data/db.json` | Datos demo restaurados tras el smoke test |

### Checkpoint

`8b856e0` — CR-003: cupones, imágenes solo dispositivo, foto asistida y pedidos $0
(2026-12-01T01:03:59Z). Registrado también en `CHECKPOINTS.md`.

## Etapa 5 — Validación de Supabase en vivo

Fecha: 2026-12-01 (UTC)
Proyecto Supabase: `ditta` (organización `dqprdxnylilkaaxfevpl`).

### Puesta en marcha

- Se vinculó el proyecto con `supabase link`.
- Se aplicaron `supabase/schema.sql` y `supabase/seed.sql` contra la base real con
  `supabase db query --linked -f`.
- Se creó `.env.local` (ignorado por Git) con la URL, las claves y
  `DITTA_DATA_BACKEND=supabase`.
- El proyecto quedó con 2 tiendas, 6 productos, 3 usuarios, 1 cupón demo y el bucket
  público `ditta-images`.

### Resultado

| Verificación | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 16 archivos, 180 tests, 0 fallos |
| `/`, `/demo`, `/login`, `/register`, `/estudio-luna` | 200 |
| Producto por UUID | 200 |
| Producto con ID inválido | 404 (se corrigió el 500 detectado en la prueba) |
| Login de tienda y `/admin`, `/admin/coupons` | 200 |
| Login de plataforma y `/tienda-admin` | 200 |
| Cupón `BIENVENIDA10` sobre Taza artesanal | 10%, $850 de descuento, total $7.650 |
| Pedido de producto a $0 | `free:true`, `status: paid`, stock descontado |
| Cupón `SUPABASEQA` 100% + pedido a $0 | descontó el subtotal, incrementó `used_count` a 1 y descontó stock |
| `POST /api/uploads` contra Supabase Storage | URL pública 200 `image/png` |
| Lectura anónima de tiendas públicas | 200 |
| Lectura anónima de `users` | 401 |
| Datos temporales de la prueba | Eliminados; base restaurada al seed |

### Corrección detectada

La base creada desde el SQL Editor/Management API no tenía `GRANT` de tablas para
`service_role` ni para la lectura pública de `anon`; RLS por sí solo no alcanza.
Se agregaron los privilegios explícitos a `supabase/schema.sql`, junto con
`alter default privileges`, y un test nuevo. La suite pasó de 179 a 180 tests.

### Checkpoint

`eb234b7` — Supabase real: esquema, grants, Storage y RPC validados
(2026-12-01T01:25:51Z). Registrado también en `CHECKPOINTS.md`.

## Etapa 6 — Aislamiento de la capa de datos

Fecha: 2026-12-02 (UTC)

### Cambios

- `src/lib/data/repository.ts` define el puerto `DataRepository` con todas las
  operaciones que consume la aplicación.
- `src/lib/data/supabase/` separa la implementación real por módulos:
  `client.ts` (credenciales y errores), `stores.ts`, `products.ts`, `coupons.ts`,
  `orders.ts`, `reservations.ts`, `analytics.ts`, `users.ts`, `storage.ts` y
  `system.ts`.
- `src/lib/data/supabase/index.ts` compone `supabaseRepository`; las consultas
  PostgREST ya no viven en un archivo monolítico.
- `src/lib/order-draft.ts` extrae el armado puro de pedidos (stock, turnos,
  cupón, subtotal, descuento y total), compartido por Supabase y JSON.
- `src/lib/data/json-db.ts` expone `jsonRepository` y cumple el mismo contrato.
- `src/lib/data/db.ts` queda como composition root: elige entre
  `supabaseRepository` y `jsonRepository` y mantiene las importaciones actuales
  desde `@/lib/data/db`.
- `src/lib/data/supabase/storage.ts` concentra la subida al bucket
  `ditta-images`; `src/lib/storage.ts` queda como fachada local/Supabase.
- Se eliminó `supabase-db.ts`; el test de configuración importa desde
  `@/lib/data/supabase`.

### Resultado

| Verificación | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 18 archivos, 246 tests, 0 fallos |
| Tests nuevos | `order-draft.test.ts` (6) y `data-repository.test.ts` (60) |
| `npm run build` | Compilado sin errores |
| Smoke Supabase | Tiendas, productos, login, cupón, pedido con turno, pedido con cupón y subida a Storage con el adaptador modular |

### Checkpoint

`1469552` — Aislar capa de datos y adaptador Supabase modular
(2026-12-02T08:11:14Z). Registrado también en `CHECKPOINTS.md`.

## Etapa 7 — Transferencia bancaria

Fecha: 2026-12-03 (UTC)

### Cambios

- `stores` incorpora `transfer_alias` y `transfer_discount_percent` (0-100).
- `orders` incorpora `payment_method`, `transfer_discount_cents`,
  `transfer_discount_percent` y `transfer_alias` como snapshot del pago.
- El checkout permite elegir Mercado Pago o transferencia. Al elegir
  transferencia, muestra el total con descuento y el alias de la tienda.
- El descuento por transferencia se aplica después del cupón, tanto en el cliente
  como en el servidor.
- La tienda confirma la transferencia desde Analítica; el endpoint valida sesión,
  pertenencia del pedido y que el método sea transferencia antes de marcar pagado.

### Resultado

| Verificación | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 19 archivos, 254 tests, 0 fallos |
| Esquema Supabase | Columnas, checks y grants aplicados al proyecto de pruebas |
| Configuración de tienda | Alias y descuento guardados y visibles en Ajustes |
| Checkout por transferencia | Pedido pendiente, subtotal ARS 8.500, descuento 10% ARS 850, total ARS 7.650 |
| Cupón + transferencia | Cupón 10% ARS 850 + transferencia 10% ARS 765, total ARS 6.885 |
| Confirmación de transferencia | Pedido pagado y stock descontado una sola vez |
| Sin alias | El servidor rechaza un checkout por transferencia |
| Pedidos de prueba | Eliminados y stock restaurado |

## Etapa 8 — Endurecimiento de autenticación y configuración

Fecha: 2026-12-04 (UTC)

### Cambios

- **Contraseñas con scrypt:** `hashPassword` usa scrypt (N=16384, r=8, p=1) con
  salt aleatorio de 16 bytes y comparación `timingSafeEqual`. El hash es
  autodescriptivo (`scrypt$N$r$p$salt$digest`), así se pueden verificar
  contraseñas con parámetros anteriores.
- **Migración transparente:** `verifyPassword` acepta los hashes SHA-256 con salt
  fijo del esquema anterior. Al iniciar sesión, `needsPasswordRehash` detecta
  hashes viejos o con otros parámetros y el login los reescribe con scrypt.
- **Capa de datos:** `DataRepository` incorpora `updateUserPassword`; los
  adaptadores JSON y Supabase lo implementan. El seed SQL conserva los hashes
  anteriores y se migran en el primer login.
- **Credenciales demo:** el formulario de login solo muestra los accesos de
  demostración cuando `NODE_ENV !== "production"`.
- **Modo demo fail-closed:** en producción `DITTA_DEMO_MODE` solo se activa con
  `true` explícito. Sin la variable, el checkout exige Mercado Pago o
  transferencia configurados. En desarrollo sigue activo por defecto.
- **Secreto de sesión:** `SESSION_SECRET` es obligatorio en producción y debe
  tener al menos 32 caracteres; si falta o es más corto, la app falla en lugar de
  firmar cookies con un secreto conocido.
- `.env.example` documenta los requisitos de `SESSION_SECRET` y del modo demo.

### Resultado

| Verificación | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 20 archivos, 272 tests, 0 fallos |
| `npm run build` | Compilado, 38 rutas, sin errores |
| Tests nuevos | `demo.test.ts` (9), auth ampliado (11), sesión ampliada (8), contrato de datos (62) |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| Hash scrypt con salt aleatorio | Dos hashes de la misma contraseña son distintos |
| Verificación de contraseña correcta e incorrecta | `true` / `false` |
| Hash SHA-256 anterior | Se verifica y `needsPasswordRehash` devuelve `true` |
| Hash scrypt actual | `needsPasswordRehash` devuelve `false` |
| Hashes mal formados o manipulados | `false` sin lanzar excepciones |
| `SESSION_SECRET` ausente o corto en producción | Lanza error explícito |
| `SESSION_SECRET` de 32+ caracteres en producción | Firma y verifica sesiones |
| Modo demo en producción sin variable | Desactivado |
| Modo demo en producción con `true` | Activado |
| Modo demo en desarrollo sin variable | Activado |

## Etapa 9 — Landing con directorio, mapa, precios y período de prueba

Fecha: 2026-12-05 (UTC)

### Cambios

- **Landing rediseñada:** `/` suma buscador de tiendas, directorio público, mapa,
  tutorial sticky del asistente, tabla de precios de Ditta Pro, CTA final de
  registro y navegación con efecto parallax. El parallax solo se aplica a la
  landing pública y respeta `prefers-reduced-motion`.
- **Directorio:** filtra por nombre de tienda, categoría, producto, barrio y
  provincia, sin distinguir mayúsculas ni acentos. Al elegir una zona —o escribir
  un barrio/provincia en el buscador— muestra los locales en el mapa.
- **Mapa:** Leaflet + OpenStreetMap sin API key, con un marcador por tienda y
  popup con enlace a la tienda. Si falta la ubicación exacta, usa el centro de la
  provincia con un desplazamiento determinístico.
- **Precios:** Ditta Pro a $10.000 ARS/mes o $100.000 ARS/año, con alternancia
  mensual/anual y ahorro anual calculado. La aclaración del período de prueba
  (3 productos y 5 ventas) usa un borde animado (`trial-accent`).
- **Tutorial sticky:** cinco pasos con un panel del asistente que queda fijo
  mientras se recorre el scroll y cambia sus mensajes según el paso visible.
- **Período de prueba aplicado en el servidor:** las tiendas nuevas arrancan en
  `trial`. Se bloquean el 4.º producto y la 6.ª venta con HTTP 403. Los productos
  archivados no cuentan; las ventas pagadas y pendientes de pago sí.
- **Modelo de tienda:** nuevas columnas `category`, `neighborhood`, `province`,
  `latitude`, `longitude` y `plan` (`trial`/`pro`). Los formularios de registro,
  ajustes y alta de plataforma piden categoría, barrio y provincia.
- **Plataforma:** `/tienda-admin` muestra el plan y permite activar Pro o volver a
  trial. `/admin/settings` muestra el plan y el uso actual del trial.
- **Seed:** `demo` queda en Pro (tiene más de 3 productos) y `estudio-luna` en
  trial. Al migrar una base existente, las tiendas previas quedan grandfathered
  en `pro`; el default para tiendas nuevas pasa a `trial`.

### Módulos nuevos

- `src/lib/locations.ts`, `src/lib/plan.ts`, `src/lib/store-directory.ts`,
  `src/lib/trial-server.ts`
- `src/components/landing/store-directory.tsx`, `store-map.tsx`,
  `assistant-tutorial.tsx`, `pricing.tsx`, `final-cta.tsx`, `parallax.tsx`

### Persistencia

- `supabase/schema.sql` agrega las columnas nuevas con `add column if not exists`,
  el check de `plan`, el grant de lectura pública y el default `trial` para altas
  nuevas.
- `supabase/seed.sql` completa ubicación y plan de las tiendas demo.
- El backend JSON normaliza los campos nuevos; los registros viejos sin `plan`
  se interpretan como `pro`.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 23 archivos, 293 tests, 0 fallos |
| `npm run build` | Compilado, 38 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| `/`, `/demo`, `/estudio-luna`, `/login`, `/register` | 200 |
| `/tienda-admin` sin sesión | 307 hacia login |
| Landing con Supabase | Muestra Palermo, Santa Fe, “Arte y diseño” y “Cerámica y branding” |
| Buscador por nombre, categoría, producto, barrio y provincia | 5 casos unitarios + `queryMatchesLocation` |
| Detección de zona escrita a mano | “palermo” y “santa fe” activan el mapa; “cerámica” no |
| Trial: 3.er producto | 200 y producto creado |
| Trial: 4.º producto | 403 con mensaje para pasar a Ditta Pro |
| Trial: 5.ª venta | 200 con pedido por transferencia |
| Trial: 6.ª venta | 403 con mensaje para pasar a Ditta Pro |
| Trial: producto archivado | No consume la cuota |
| `demo` (Pro) | Puede superar los límites y Ajustes muestra Ditta Pro |
| `estudio-luna` (trial) | Ajustes muestra Período de prueba y el uso actual |
| Migración Supabase en vivo | Columnas y planes aplicados; datos de prueba eliminados |
| Datos locales de la prueba | `.data/db.json` restaurado tras el smoke test |

### Checkpoint

`9a28df1` — Landing con directorio, mapa, precios, tutorial y trial
(2026-12-05T06:50:51Z). Registrado también en `CHECKPOINTS.md`.

## Etapa 10 — Landing con la paleta de marca

Fecha: 2026-12-05 (UTC)

### Cambios

- **Paleta de marca scoped:** la landing pública usa `#F887DE` (rosa) y
  `#DDFFF7` (menta) como colores de marca. En `src/app/globals.css` se definen los
  tokens `--brand-primary`, `--brand-secondary`, `--brand-ink`, `--brand-ink-soft`,
  `--brand-strong`, `--brand-surface`, `--brand-mint` y `--brand-border`.
- **Alcance:** las clases se aplican bajo `.landing` (`brand-card`, `brand-chip`,
  `btn-brand`, `btn-mint`, `btn-outline-brand`, `brand-icon`, `landing-kicker`).
  Solo las usan `src/app/page.tsx` y los componentes de `src/components/landing/`;
  las tiendas públicas y los paneles de administración conservan su tema.
- **Header y hero:** logo, chip de “sin comisiones”, métricas y tarjeta demo con
  superficies y acentos de marca. El parallax decorativo usa los mismos tonos.
- **Directorio y mapa:** buscador, filtros, estado vacío, tarjetas de tienda y
  marcador de Leaflet con el rosa de marca; el mapa mantiene el fondo menta.
- **Tutorial sticky:** panel del asistente sobre tinta de marca, burbujas rosa y
  menta, paso activo y barra de progreso con los nuevos tonos.
- **Precios:** toggle mensual/anual, aclaración animada del trial (`trial-accent`)
  y tarjetas de Prueba/Pro reestiladas; Pro conserva el fondo tinta con acentos
  rosa y menta.
- **CTA final y footer:** fondo tinta, botón rosa de marca, enlace secundario menta
  y footer con bordes y enlaces de marca.

### Archivos

- `src/app/globals.css`, `src/app/page.tsx`
- `src/components/landing/store-directory.tsx`, `store-map.tsx`,
  `assistant-tutorial.tsx`, `pricing.tsx`, `final-cta.tsx`

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 23 archivos, 293 tests, 0 fallos |
| `npm run build` | Compilado, 38 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| `/`, `/demo`, `/estudio-luna`, `/login`, `/register` | 200 |
| Landing contiene directorio, tutorial, precios, CTA y `trial-accent` | Sí |
| Clases de marca solo en la landing | Confirmado; no aparecen en tienda ni admin |
| Contraste de textos sobre tinta, rosa y menta | Revisado visualmente |
| Parallax y animaciones | Respetan `prefers-reduced-motion` |

### Checkpoint

`150f2c6` — Landing con paleta de marca (2026-12-05T07:10:35Z). Registrado
también en `CHECKPOINTS.md`.

## Etapa 11 — Filtros independientes y Premium manual

Fecha: 2026-12-05 (UTC)

### Cambios

- **Filtros independientes en la landing:** `filterStores` ahora ignora el comodín
  `Todos` en categoría, provincia y barrio. Antes el valor inicial `Todos` se
  trataba como un filtro real y vaciaba los resultados, por lo que había que
  elegir los tres criterios para ver tiendas. Ahora cada criterio funciona solo y
  se pueden combinar de a uno, de a dos o los tres.
- **Barrios sin provincia:** `listNeighborhoods` también ignora `Todos`, así el
  selector de barrio lista todos los barrios aunque no se haya elegido una
  provincia.
- **Copia del directorio:** se aclara que cada criterio funciona por separado.
- **Premium en el panel de plataforma:** `/tienda-admin` suma un interruptor
  “Activar Premium” / “Premium activo” por tienda, que llama al `PATCH` existente
  con `plan: "pro"` o `plan: "trial"`. La activación es manual, sin suscripción ni
  cobro, pensada para sorteos o cuentas bonificadas.
- **Visibilidad del plan:** la columna Plan muestra `Premium` / `Trial`, el
  resumen suma la cantidad de tiendas Premium y una nota explica la activación
  manual. El panel de la tienda sigue mostrando el plan como Ditta Pro.

### Archivos

- `src/lib/store-directory.ts`, `src/components/landing/store-directory.tsx`
- `src/app/tienda-admin/page.tsx`, `src/components/tienda-admin/store-actions.tsx`
- `tests/store-directory.test.ts`

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 23 archivos, 294 tests, 0 fallos |
| `npm run build` | Compilado, 38 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| Sin filtros la landing lista todas las tiendas | Sí (`2 tiendas`, sin estado vacío) |
| Solo categoría / solo provincia / solo barrio / solo texto | Cubierto por tests unitarios |
| `listNeighborhoods` con `Todos` | Lista todos los barrios |
| `/tienda-admin` con sesión de plataforma | Renderiza “Activar Premium”, “Premium activo” y la nota |
| `PATCH /api/tienda-admin/stores/[id]` con `plan` | Ya soportado; el interruptor lo usa |

### Checkpoint

`aae3613` — Filtros independientes y Premium manual (2026-12-05T07:18:43Z).
Registrado también en `CHECKPOINTS.md`.

## Etapa 12 — Directorio completo en `/tiendas`

Fecha: 2026-12-07 (UTC)

### Cambios

- **Ruta `/tiendas`:** nueva página pública que lista todas las tiendas activas
  con el mismo buscador y mapa de la landing, sin límite de tarjetas.
- **Filtros desde la URL:** la página lee `q`, `categoria`, `provincia` y
  `barrio` desde `searchParams` y los aplica como estado inicial del buscador.
- **CTA desde la landing:** el directorio de `/` muestra hasta 6 tarjetas; si hay
  más tiendas activas, aparece “Ver todas las Dittas” y la URL de destino
  conserva los filtros vigentes.
- **Carga compartida:** `loadStoreDirectory()` se movió a
  `src/lib/store-directory-server.ts` para reutilizarlo entre `/` y `/tiendas`.
- **Helpers testeables:** `parseStoreDirectoryFilters` y `limitDirectoryItems`
  concentran la lectura de parámetros y el recorte de tarjetas.

### Archivos

- `src/app/tiendas/page.tsx` (nueva), `src/app/page.tsx`
- `src/components/landing/store-directory.tsx`
- `src/lib/store-directory.ts`, `src/lib/store-directory-server.ts` (nuevo)
- `tests/store-directory.test.ts`

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 23 archivos, 296 tests, 0 fallos |
| `npm run build` | Compilado, 39 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| `GET /tiendas` | 200 |
| `GET /tiendas?categoria=Arte y diseño&q=taza` | 200, filtra a 1 tienda |
| Lectura de parámetros, valores vacíos y arrays | Cubierto por tests unitarios |
| Recorte por `limit` y listas sin límite | Cubierto por tests unitarios |
| Landing con 6 tarjetas y CTA solo si hay más | Lógica cubierta por `limitDirectoryItems` y `hasMore` |

### Checkpoint

`fff4d5a` — Directorio completo en `/tiendas` (2026-12-07T01:59:05Z).
Registrado también en `CHECKPOINTS.md`.

## Etapa 13 — Ditta, cupones de uso único y MiCorreo

Fecha: 2026-12-07 (UTC)

### Cambios

- **Asistente renombrado a Ditta:** landing, tutorial, precio, admin, chat,
  formularios, mensajes de API y metadatos usan “Ditta” en lugar de “asistente”.
- **Cupones de uso único:** se representan con `maxUses = 1`. Se pueden crear
  pidiéndolo a Ditta (“de un solo uso”, “una sola compra”) o alternar desde
  `/admin/coupons`; el estado muestra “Uso único” / “Uso único agotado” y el
  checkout rechaza el cupón después de la primera compra pagada.
- **Integración MiCorreo:** configuración por tienda (credenciales, ambiente,
  código postal de origen y paquete), cotización desde el checkout, elección de
  sucursal, re-cotización en el servidor e importación del envío al confirmar el
  pago.
- **Modelo de datos:** nuevas columnas `mi_correo_*`, `package_*` en `stores` y
  `shipping jsonb` en `orders`, con migraciones incrementales. Las columnas con
  credenciales no se agregan al grant público de `stores`.
- **Checkout:** el costo del envío se suma después de cupón y descuento por
  transferencia. El navegador no define el precio: el servidor vuelve a cotizar y
  si la tarifa elegida cambió responde `409` para que el comprador actualice.
- **Post-pago:** pagos de Mercado Pago, webhook, transferencia confirmada y pago
  simulado importan el envío a MiCorreo sin revertir el pago si la importación
  falla.

### Archivos principales

- `src/lib/micorreo.ts`, `src/lib/micorreo-server.ts`, `src/lib/shipping.ts`
- `src/app/api/shipping/quote/route.ts`, `src/app/api/shipping/agencies/route.ts`
- `src/app/api/checkout/route.ts`, `src/components/store/checkout-form.tsx`
- `src/app/api/orders/[id]/*`, `src/app/api/webhooks/mercadopago/route.ts`
- `src/app/admin/settings/*`, `src/components/admin/settings-form.tsx`
- `src/lib/data/*`, `supabase/schema.sql`
- `tests/shipping.test.ts`, `tests/order-draft.test.ts`, `tests/coupons.test.ts`,
  `tests/assistant.test.ts`, `tests/supabase-schema.test.ts`

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 24 archivos, 311 tests, 0 fallos |
| `npm run build` | Compilado, 40 rutas, sin errores |

### Pruebas específicas

| Verificación | Resultado |
|---|---|
| Build aislado en copia temporal con `DITTA_DATA_BACKEND=json` | `next build` y `next start` OK |
| `/`, `/demo`, `/demo/checkout`, `/demo/order/order-demo-1`, `/login`, `/tiendas` | 200 |
| `POST /api/shipping/quote` con tienda sin MiCorreo | `400` con mensaje de configuración |
| `GET /api/shipping/agencies` con tienda sin MiCorreo | `400` con mensaje de configuración |
| Landing | Muestra “Ditta en lugar de panel” y “Hablá con Ditta” |
| Cupón de uso único | Creación, estado y rechazo tras el primer uso cubiertos por tests |
| Cálculo de envío en el total | Cubierto por `tests/order-draft.test.ts` |

### Limitaciones de esta etapa

- La API real de MiCorreo no se ejecutó contra Correo Argentino porque requiere
  credenciales de comercio. Los endpoints, cuerpos y respuestas se implementaron
  según el PDF provisto; la cotización y la importación deben probarse con las
  credenciales de una tienda real en ambiente `test`.
- La importación de envíos no tiene reintento automático; si falla, queda el log
  del servidor y el pedido sigue pagado.

## Limitaciones conocidas

- El pago real de Mercado Pago no se ejecutó (requiere cuenta y token de la tienda);
  el flujo se verificó en modo demo y con pedidos de total $0.
- No se incluyen tests E2E de navegador; la cobertura es unitaria sobre la lógica de
  dominio y pruebas de humo sobre el servidor real.
- La build se genera con el backend configurado en el entorno; con Supabase conviene
  verificar el despliegue final en Vercel.
- La validación de Supabase fue funcional, no de carga ni de rendimiento a escala.

## Etapa 1.2.0 — OAuth de Mercado Pago

Fecha: 2026-12-09 (UTC)

### Cambios verificados

- Conexión OAuth desde `/admin/settings` con state firmado, cookie `httpOnly`
  de un solo uso y validación contra la sesión de la tienda.
- Intercambio de `code` por tokens y renovación con `refresh_token` rotativo.
- Tokens cifrados en reposo con AES-256-GCM; los tokens manuales viejos en
  texto plano siguen funcionando.
- Checkout, webhook y sincronización manual usan el token vigente.
- Migración `supabase/migrations/20261210_mp_oauth.sql` aplicada al proyecto
  `fgjgemvznqfropjrhfcm`.
- `node scripts/verify-supabase.mjs` confirma las columnas nuevas y que
  `mp_refresh_token` no es legible con la anon key.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 27 archivos, 335 tests, 0 fallos |
| `npm run build` | Compilado, 47 rutas, sin errores |
| `supabase db push --linked` | Migración `20261210_mp_oauth.sql` aplicada |
| `node scripts/verify-supabase.mjs` | Todo listo |

### Limitaciones

- El flujo real contra Mercado Pago no se ejecutó porque requiere una app de
  plataforma aprobada con `MP_CLIENT_ID` y `MP_CLIENT_SECRET`. La firma del
  state, el intercambio y el refresh están cubiertos con `fetch` mockeado.
- La deduplicación de refreshes es en memoria por instancia. En un despliegue
  serverless con varias instancias, dos refreshes simultáneos podrían competir;
  el refresh ocurre cada ~180 días por tienda, así que el riesgo es bajo.

## Etapa 1.2.0 — Sesiones persistentes de 24 horas

Fecha: 2026-12-10 (UTC)

### Cambios verificados

- La cookie `ditta_session` ya no contiene el payload de la sesión: lleva un
  token opaco aleatorio de 256 bits (43 caracteres base64url).
- `public.sessions` guarda solo el HMAC-SHA256 del token, con `expires_at` a 24
  horas. El token crudo nunca se persiste.
- `getSession` consulta la base, rechaza sesiones vencidas y elimina la fila.
- `logout` elimina la fila de `sessions` y borra la cookie; una cookie copiada
  deja de funcionar de inmediato.
- Al volver a iniciar sesión desde el mismo navegador se revoca la sesión previa.
- La cookie mantiene `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` en producción
  y ahora `Max-Age=86400` (24 horas).
- `SESSION_SECRET` se usa para el HMAC del identificador; rotarlo invalida todas
  las sesiones.
- Migración `supabase/migrations/20261211_sessions.sql` aplicada al proyecto
  `fgjgemvznqfropjrhfcm`.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 27 archivos, 351 tests, 0 fallos |
| `npm run build` | Compilado, sin errores |
| `supabase db push --linked` | Migración `20261211_sessions.sql` aplicada |
| `node scripts/verify-supabase.mjs` | Todo listo |

### Prueba de humo (backend JSON y Supabase)

| Verificación | Resultado |
|---|---|
| Registro público | Crea tienda activa + usuario `store` con `storeId` correcto y hash scrypt |
| `role: "platform"` en el body del registro | Ignorado; el usuario queda como `store` |
| Login con credenciales válidas | 200 y cookie `Max-Age=86400` |
| Login con clave incorrecta o email inexistente | 401 con mensaje genérico |
| Acceso a `/admin` sin sesión o con token inventado | 307 al login |
| Cookie firmada del esquema anterior | Rechazada (307) |
| Replay de la cookie después de logout | 307; la fila desaparece de `sessions` |
| Sesión con `expires_at` en el pasado | 307 y fila eliminada |
| Login desde el mismo navegador | Revoca el token anterior y emite uno nuevo |
| Tienda autenticada en `/tienda-admin` | 307; plataforma autenticada → 200 |
| Supabase: login demo y logout | Sesión creada y eliminada; 0 filas restantes |

### Hallazgos pendientes (no bloqueantes)

- No hay rate limiting ni bloqueo progresivo en login/registro.
- El registro crea la tienda antes que el usuario; si la creación del usuario
  falla por una carrera, queda una tienda publicada sin cuenta.
- La contraseña mínima es de 6 caracteres y el email no valida formato.
- `supabase/seed.sql` sigue insertando hashes SHA-256 legacy; se migran en el
  primer login. En el proyecto actual los 3 usuarios ya están en scrypt.
- `SESSION_SECRET` local tiene 64 caracteres y no es el placeholder. No se pudo
  verificar el entorno de Vercel desde el repositorio: no hay CLI, `.vercel` ni
  remote de Git configurados.
- `NEXT_PUBLIC_APP_URL` sigue apuntando a un túnel de Cloudflare que ya no
  resuelve; no hay despliegue productivo comprobable.

## Etapa 1.2.0 — Auditoría de aislamiento entre tiendas

Fecha: 2026-12-10 (UTC)
Entorno: macOS, Node v22.18.0. Pruebas de API sobre una copia temporal del
proyecto con backend JSON (`DITTA_DATA_BACKEND=json`, puerto 3215) y sesiones
reales de dos tiendas: `demo@ditta.app` (`store-demo`) y
`hola@estudioluna.ar` (`store-luna`). Los recursos de Luna usados como carnada
fueron `prod-vela`, un cupón creado vía asistente y un pedido por transferencia.

### Objetivo

Comprobar que una cuenta `store` solo puede leer y mutar los recursos de su
propia tienda, que la plataforma queda separada por rol, y que ningún secreto
viaja al navegador.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 27 archivos, 351 tests, 0 fallos |
| `npm run build` | Compilado, todas las rutas dinámicas, sin errores |

### Recursos de otra tienda (sesión `store-demo` contra Luna)

| Operación | Resultado |
|---|---|
| `PATCH /api/products/prod-vela` | 404 — Producto no encontrado |
| `DELETE /api/products/prod-vela` | 404 |
| `PATCH /api/coupons/<cupón-luna>` | 404 — Cupón no encontrado |
| `POST /api/orders/<pedido-luna>/confirm-transfer` | 404 — Pedido no encontrado |
| `POST /api/orders/<pedido-luna>/cancel-transfer` | 404 |
| Producto, cupón y pedido de Luna después de los intentos | Sin cambios (`active`, activo, `pending_payment`) |

El patrón es consistente: se lee el recurso, se compara `storeId` con
`session.storeId` y se responde 404 sin filtrar si el recurso existe.

### Manipulación de IDs desde el navegador

| Intento | Resultado |
|---|---|
| `POST /api/products` con `storeId: "store-luna"` | 200; el producto se crea en `store-demo` |
| `PATCH /api/store` con `id`/`storeId` de Luna | 200; solo cambia la tienda demo |
| Asistente `update_price` sobre `prod-vela` | 404 |
| Asistente `create_coupon` con `productIds` de Luna | 400 — ítems ajenos |
| URL `/demo/p/prod-vela` y `/estudio-luna/p/prod-taza` | 404 |
| URL `/demo/order/<pedido-luna>` y `/estudio-luna/order/order-demo-1` | 404 |
| `POST /api/checkout` de demo con `prod-vela` | 400 — Producto no encontrado |
| `POST /api/coupons/validate` de demo con `prod-vela` | 400 — productos no encontrados |

Los IDs y el `storeId` del body se ignoran siempre: la tienda sale de la sesión
y las escrituras se resuelven con esa tienda como filtro.

### Endpoints de plataforma

| Petición | Resultado |
|---|---|
| `PATCH /api/tienda-admin/stores/store-luna` con cookie `store` | 401 |
| `POST /api/tienda-admin/stores` con cookie `store` | 401 |
| `PATCH /api/tienda-admin/stores/store-luna` sin sesión | 401 |
| `/tienda-admin` con cookie `store` | 307 → `/login?next=/tienda-admin` |
| `/tienda-admin` con cuenta `platform` | 200 |
| `/platform` sin sesión | 307 → login |

El rol se valida en el servidor: ni la UI ni un body manipulado alcanzan las
rutas de plataforma.

### Secretos y variables de entorno

| Verificación | Resultado |
|---|---|
| Archivos `.env` versionados | Solo `.env.example`; el resto está en `.gitignore` |
| `SUPABASE_SERVICE_ROLE_KEY` en `.next/static` | No aparece |
| `SESSION_SECRET`, `MP_CLIENT_SECRET`, `MP_TOKEN_ENCRYPTION_KEY`, `MP_OAUTH_STATE_SECRET` en `.next/static` | No aparecen |
| Componentes `"use client"` con `process.env` | Ninguno |
| Props de Ajustes y checkout | Solo estado enmascarado (`mpConnected`, `miCorreoHasPassword`), nunca tokens ni claves |
| Variables públicas usadas | Únicamente `NEXT_PUBLIC_APP_URL` y `NEXT_PUBLIC_SUPABASE_URL` |

El service role de Supabase y las claves de sesión, cifrado y OAuth se leen solo
en módulos de servidor.

### Endurecimiento aplicado

- `POST /api/webhooks/mercadopago` ahora lee el pedido referenciado por
  `external_reference` y verifica que `order.storeId` coincida con la tienda del
  query string `?store=`. Si no coincide, responde `{ ok: true, ignored: true }`
  y no marca pagos. Antes solo confiaba en el `external_reference`.

### Riesgos residuales (documentados, no bloqueantes)

- `POST /api/orders/[id]/sync` no exige sesión: quien tenga el UUID del pedido
  puede pedir la reconciliación con Mercado Pago y ver el estado. El UUID actúa
  como capacidad; no expone datos del cliente.
- `POST /api/orders/[id]/pay` tampoco exige sesión, pero solo funciona en modo
  demo (403 en producción).
- `POST /api/uploads` y `GET /api/uploads/[name]` son globales por diseño: no
  están asociados a una tienda y la lectura es pública.
- `POST /api/visits` acepta cualquier `storeId` sin autenticación; permite
  inflar métricas de visitas, no leer datos.
- El webhook no compara importe ni moneda del pago contra el total del pedido.
- La página pública del pedido muestra los datos del cliente a quien tenga el
  UUID del pedido.
- Sin rate limiting en login y registro; el registro crea la tienda antes que
  el usuario (riesgo de tienda huérfana).
- Las contraseñas por defecto de las cuentas demo y plataforma en Supabase
  siguen activas y deben rotarse antes de producción.

## Etapa 1.3.0 — Observabilidad comercial, onboarding y seguridad continua

Fecha: 2026-12-10 (UTC)
Entorno: macOS, Node v22.18.0, Supabase `fgjgemvznqfropjrhfcm` y build local.

### Comandos

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npm test` | 32 archivos, 393 tests, 0 fallos |
| `npm run build` | Compilado, sin errores (PostCSS 8.5.34) |
| `npm run audit` | 0 vulnerabilidades |
| `npm run verify:supabase` | Todo listo |
| `npm run prune` | Dry-run: 0 sesiones vencidas, 0 visitas fuera de retención |
| `supabase db push --linked` | Migración `20261212_analytics_indexes.sql` aplicada |

### Dashboard de plataforma

| Verificación | Resultado |
|---|---|
| `/tienda-admin` con cuenta plataforma | 200 |
| Secciones “Actividad comercial”, “Embudo de activación”, conversión y Trial → Premium | Presentes |
| Tabla de tiendas con ítems no archivados | Usa el agregado, sin una consulta por tienda |
| Datos personales de compradores | No se muestran en el dashboard |

El cálculo vive en `src/lib/platform-analytics.ts` (función pura) y lo comparten
los adaptadores JSON y Supabase. La consulta Supabase trae solo columnas
necesarias en cinco lecturas en paralelo.

### Onboarding de vendedores

| Verificación | Resultado |
|---|---|
| `/admin` con cuenta store | 200 |
| Tarjeta “Primeros pasos” | Presente con progreso y links |
| Pasos | Perfil, primer producto, cobros y primera venta |
| Tienda con todo completo | La tarjeta no se muestra |

### Pruebas de autorización automatizadas

`tests/authorization.test.ts` (16 casos) verifica en el servidor:

- 401 sin sesión y con rol `platform` en rutas de tienda;
- 404 al editar/borrar productos, cupones y pedidos de otra tienda, sin llamar a
  la mutación;
- que el `storeId` del body se ignore al crear productos;
- que `PATCH /api/store` actualice solo la tienda de la sesión;
- que plataforma exija rol `platform`;
- que el webhook ignore un pago cuyo pedido pertenece a otra tienda y marque
  pagado solo el pedido correcto.

### Dependencias

- `npm audit` pasó de 9 avisos (2 críticos, 3 altos) a 0.
- Vitest 2.1.9 → 5.1.2 con Vite 8; la suite completa sigue pasando.
- Se eliminó `zod` porque no se usaba.
- PostCSS quedó unificado en 8.5.34 con override; el build de Next 15.5.29
  funciona.
- Next.js 16 no se aplicó: es un salto major y queda para una ventana
  planificada con regresión completa.

### Retención y operación

- `scripts/prune-data.mjs` borra sesiones vencidas y visitas fuera de retención;
  por defecto es dry-run y requiere `--apply`.
- `GET /api/cron/prune` ejecuta la misma limpieza en producción y `vercel.json`
  la programa a las 04:00 UTC. Sin `CRON_SECRET` responde 503 y con un token
  inválido 401; los tests cubren ambos casos.
- `deleteExpiredSessions` y `deleteVisitsBefore` devuelven el conteo de filas
  borradas (JSON y Supabase), que el cron expone en la respuesta.
- `docs/data-retention.md` define plazos y advierte que borrar una tienda
  elimina sus pedidos por `on delete cascade`; para bajas usar suspensión.
- `scripts/load-smoke.mjs` mide RPS y p50/p95/p99 sin dependencias. Se validó
  localmente contra el build de producción (27 requests, 0 errores, p95 564 ms
  incluyendo la latencia a Supabase); falta ejecutarlo contra staging.

### Backlog post-lanzamiento

`docs/post-launch.md` mapea las secciones 13–16 del checklist con estado
(Hecho / Parcial / Pendiente) y evidencia. Nada de ese backlog bloquea el
lanzamiento si los controles P0/P1 siguen aprobados.

### Hallazgos pendientes

- No hay APM ni métricas automáticas de costo por tienda.
- El embudo Trial → Premium es una foto actual; no hay cohortes históricas.
- No se registran búsquedas de compradores ni hay reportes CSV.
- La prueba de carga solo se validó localmente como herramienta, no contra un
  entorno staging real.
- El cron de retención ya está programado en `vercel.json`; falta verificar en
  producción que `CRON_SECRET` esté cargado y que la primera ejecución diaria
  devuelva 200.
