# Verificación final — TASK-DEV-001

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

## Limitaciones conocidas

- **Supabase no se probó en vivo**: el entorno local no tiene credenciales ni Docker
  para levantar una instancia. La cobertura es de mappers, selección de backend y
  validación estática del SQL; el adaptador debe probarse contra un proyecto real
  antes del despliegue.
- El pago real de Mercado Pago no se ejecutó (requiere cuenta y token de la tienda);
  el flujo se verificó en modo demo.
- No se incluyen tests E2E de navegador; la cobertura es unitaria sobre la lógica de
  dominio y pruebas de humo sobre el servidor real.
- La build se genera con el backend JSON; con Supabase conviene verificar el
  despliegue en Vercel con las variables configuradas.
