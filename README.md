# Ditta — MVP

Tiendas online para emprendedores y pequeños comercios. Cada tienda se configura
por completo (catálogo, servicios con turnos, tema, WhatsApp, Instagram y su propia
cuenta de Mercado Pago) y se administra mediante un asistente, sin panel clásico.

Implementado según `PC-002` (Product Contract) y `DC-001` (Design Contract) del
proceso AerOS Personal, tarea `TASK-DEV-001`.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3
- Supabase (esquema y seed incluidos en `supabase/`)
- Mercado Pago Checkout Pro (por tienda)
- Vitest para tests unitarios

## Inicio rápido

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abrí <http://localhost:3000>.

La primera ejecución crea `.data/db.json` con datos de demostración (ignorado por Git).

### Credenciales demo

| Rol | Email | Contraseña | Panel |
|---|---|---|---|
| Dueño de plataforma | `admin@ditta.app` | `ditta-admin` | `/platform` |
| Tienda demo | `demo@ditta.app` | `ditta-store` | `/admin` |
| Tienda Estudio Luna | `hola@estudioluna.ar` | `ditta-store` | `/admin` |

Configurables con `PLATFORM_ADMIN_EMAIL`, `PLATFORM_ADMIN_PASSWORD` y
`STORE_ADMIN_PASSWORD`.

## Recorrido funcional

- **Tienda:** `/demo` y `/estudio-luna` (perfil, catálogo, Instagram, WhatsApp).
- **Producto:** `/demo/p/prod-taza`.
- **Servicio con turnos:** `/demo/p/prod-consultoria` (fecha y hora en GMT-3).
- **Carrito y checkout invitado:** sin crear cuenta.
- **Resultado del pedido:** `/demo/order/[orderId]`.
- **Admin de tienda:** `/admin` (productos, tema, configuración, analítica, asistente).
- **Asistente:** crea productos y servicios y edita precio, stock, descripción y calendario;
  también aplica temas y reporta visitas y ventas.
- **Plataforma:** `/platform` (alta de tiendas y aprobación manual).
- **Registro de tienda:** `/register`, con carga opcional de los primeros productos.
- **Login:** `/login`.

## API principal

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/slots?productId=&date=` | Franjas disponibles en GMT-3 |
| `POST` | `/api/visits` | Registro de visita por tienda |
| `POST` | `/api/checkout` | Crea el pedido y la preferencia de pago |
| `POST` | `/api/assistant` | Interpreta el pedido al asistente |
| `POST` | `/api/assistant/apply` | Aplica la acción confirmada |
| `PATCH` | `/api/store` | Configuración de la tienda |
| `POST/PATCH` | `/api/products`, `/api/products/[id]` | Catálogo |
| `POST` | `/api/auth/login`, `/api/auth/register`, `/api/auth/logout` | Sesiones |
| `GET/POST/PATCH` | `/api/platform/stores` | Alta y aprobación de tiendas |
| `POST` | `/api/webhooks/mercadopago` | Confirmación de pago y descuento de stock |

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL base para retornos de Mercado Pago |
| `NEXT_PUBLIC_SUPABASE_URL` | Proyecto Supabase (producción) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servidor de Supabase |
| `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` | Dueño de plataforma |
| `STORE_ADMIN_PASSWORD` | Contraseña inicial de las tiendas demo |
| `SESSION_SECRET` | Firma HMAC de las cookies de sesión |
| `DITTA_DEMO_MODE` | `true` permite checkout sin Mercado Pago conectado |

## Tests y build

```bash
npm test          # 85 tests unitarios (Vitest)
npm run build     # build de producción (18 rutas)
```

Cobertura actual de la lógica pura: carrito y totales, moneda ARS, fechas y franjas
GMT-3, disponibilidad de turnos, temas, asistente (incluida edición de
descripciones), sesiones firmadas, passwords, slugs reservados, datos semilla y
productos iniciales del alta de tienda.

## Persistencia y despliegue

- En local/demo la persistencia es un archivo JSON (`.data/db.json`), pensado para
  presupuesto $0 y para probar el flujo completo sin servicios externos.
- `supabase/schema.sql` y `supabase/seed.sql` definen el modelo relacional con RLS
  para producción. Conectar `src/lib/data/db.ts` al cliente de Supabase es el
  siguiente paso para el despliegue real en Vercel + Supabase.
- Cada tienda conecta su propio `mpAccessToken`; Ditta no cobra comisiones.
- El alta de tiendas queda `pending` y la aprueba el dueño de plataforma.
- `DITTA_DEMO_MODE=true` simula el pago para probar el MVP sin Mercado Pago.

## Checkpoints de seguridad

Cada etapa completada se guarda con un commit y queda registrada en
`CHECKPOINTS.md`:

```bash
./scripts/checkpoint.sh "descripción de la etapa"
```

Para restaurar una etapa: `git checkout <hash> -- .`

## Estructura

```
src/app/            rutas y páginas (tienda, admin, plataforma, auth, API)
src/components/     componentes de cliente y UI
src/lib/            lógica de dominio (carrito, fechas, temas, asistente, datos)
supabase/           esquema y seed para producción
tests/              suite de Vitest
scripts/            utilidades (checkpoint)
```
