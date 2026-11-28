# Verificación — Ditta MVP

Este documento registra las verificaciones por etapa: TASK-DEV-001 (MVP base),
TASK-DEV-002 (backend Supabase) y CR-002 (ajustes de producto).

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
  interfaz sobre `@supabase/supabase-js`.
- `supabase-mappers.ts` convierte entre `snake_case` y las entidades del dominio.
- `supabase/schema.sql` define tablas, RLS y las funciones atómicas
  `ditta_mark_order_paid` y `ditta_mark_order_failed`.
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

## Limitaciones conocidas

- **Supabase no se probó en vivo**: el entorno local no tiene credenciales ni Docker
  para levantar una instancia. La cobertura es de mappers, selección de backend y
  validación estática del SQL; el adaptador debe probarse contra un proyecto real
  antes del despliegue.
- **Supabase Storage no se probó en vivo**: la subida de imágenes se validó con el
  backend JSON y el almacenamiento local; falta la prueba contra el bucket real.
- El pago real de Mercado Pago no se ejecutó (requiere cuenta y token de la tienda);
  el flujo se verificó en modo demo.
- No se incluyen tests E2E de navegador; la cobertura es unitaria sobre la lógica de
  dominio y pruebas de humo sobre el servidor real.
- La build se genera con el backend JSON; con Supabase conviene verificar el
  despliegue en Vercel con las variables configuradas.
