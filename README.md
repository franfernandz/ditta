# Ditta — MVP

Tiendas online para emprendedores y pequeños comercios. Cada tienda se configura
por completo (catálogo, servicios con turnos, disponibilidad semanal, feriados,
tema, WhatsApp, imágenes y su propia cuenta de Mercado Pago) y se administra
mediante un asistente, sin panel clásico.

Implementado según `PC-002` (Product Contract) y `DC-001` (Design Contract) del
proceso AerOS Personal, tareas `TASK-DEV-001`, `TASK-DEV-002` y `TASK-DEV-003`
(CR-002).

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3
- Supabase para producción (esquema, seed, RLS, Storage y RPC de pago en `supabase/`)
- Persistencia local con JSON para demo (`DITTA_DATA_BACKEND=json`)
- Mercado Pago Checkout Pro (por tienda)
- Vitest para tests unitarios

## Inicio rápido

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abrí <http://localhost:3000>.

Sin credenciales de Supabase, la primera ejecución crea `.data/db.json` con datos de
demostración (ignorado por Git). Las imágenes subidas en modo local se guardan en
`.data/uploads`. Con `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`
definidas, la app usa Supabase automáticamente.

### Credenciales demo

| Rol | Email | Contraseña | Panel |
|---|---|---|---|
| Dueño de plataforma | `admin@ditta.app` | `ditta-admin` | `/tienda-admin` |
| Tienda demo | `demo@ditta.app` | `ditta-store` | `/admin` |
| Tienda Estudio Luna | `hola@estudioluna.ar` | `ditta-store` | `/admin` |

Configurables con `PLATFORM_ADMIN_EMAIL`, `PLATFORM_ADMIN_PASSWORD` y
`STORE_ADMIN_PASSWORD`.

## Recorrido funcional

- **Tienda:** `/demo` y `/estudio-luna` (perfil, catálogo, WhatsApp y email opcional).
- **Producto:** `/demo/p/prod-taza`.
- **Servicio con turnos:** `/demo/p/prod-consultoria` (fecha y hora en GMT-3, con
  disponibilidad por día y franja).
- **Carrito y checkout invitado:** sin crear cuenta.
- **Resultado del pedido:** `/demo/order/[orderId]`.
- **Admin de tienda:** `/admin` (productos, tema, configuración, analítica, asistente).
- **Asistente:** crea productos y servicios, edita precio, stock, descripción,
  disponibilidad y calendario, archiva ítems con deshacer, habilita o deshabilita
  reservas en feriados, aplica temas y reporta visitas y ventas.
- **Plataforma:** `/tienda-admin` (supervisión y suspensión de tiendas). La ruta
  anterior `/platform` redirige a `/tienda-admin`.
- **Registro de tienda:** `/register`, con foto de perfil opcional y carga de los
  primeros productos. La tienda queda activa automáticamente.
- **Login:** `/login`.

## Calendario y feriados

- Franjas fijas en GMT-3: mañana 07:00–12:00, tarde 12:00–19:00 y noche
  19:00–00:00 del día siguiente.
- Cada servicio con calendario define qué días y franjas ofrece. El valor inicial
  es todos los días con mañana y tarde; la noche es opt-in.
- Los feriados nacionales argentinos se calculan con fechas fijas y móviles
  (Carnaval y Viernes Santo). Cada tienda decide si toma reservas en feriados; el
  valor inicial es sí, para conservar el comportamiento anterior.

## Imágenes

- Se pueden subir imágenes JPG, JPEG, PNG o AVIF de hasta 50 MB desde el
  dispositivo, o seguir usando una URL.
- En producción se guardan en el bucket público `ditta-images` de Supabase
  Storage; el servidor sube con la service role key.
- En la demo local se guardan en `.data/uploads` y se sirven desde
  `/api/uploads/[name]`.
- La foto de perfil también puede cargarse al registrarse. Si la subida falla, la
  tienda se crea igual y la foto se puede reintentar desde Ajustes.

## API principal

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/slots?productId=&date=` | Franjas disponibles en GMT-3, feriados y días deshabilitados |
| `POST` | `/api/visits` | Registro de visita por tienda |
| `POST` | `/api/checkout` | Crea el pedido y la preferencia de pago |
| `POST` | `/api/assistant` | Interpreta el pedido al asistente |
| `POST` | `/api/assistant/apply` | Aplica la acción confirmada y devuelve el undo |
| `PATCH` | `/api/store` | Configuración de la tienda y feriados |
| `POST/PATCH` | `/api/products`, `/api/products/[id]` | Catálogo y disponibilidad |
| `POST` | `/api/uploads` | Subida de imágenes (solo tienda autenticada) |
| `GET` | `/api/uploads/[name]` | Sirve imágenes del modo demo local |
| `POST` | `/api/auth/login`, `/api/auth/register`, `/api/auth/logout` | Sesiones |
| `GET/POST/PATCH` | `/api/tienda-admin/stores` | Supervisión de tiendas |
| `POST` | `/api/webhooks/mercadopago` | Confirmación de pago y descuento de stock |

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL base para retornos de Mercado Pago |
| `NEXT_PUBLIC_SUPABASE_URL` | Proyecto Supabase (producción y Storage) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servidor de Supabase (datos y Storage) |
| `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` | Dueño de plataforma |
| `STORE_ADMIN_PASSWORD` | Contraseña inicial de las tiendas demo |
| `SESSION_SECRET` | Firma HMAC de las cookies de sesión |
| `DITTA_DEMO_MODE` | `true` permite checkout sin Mercado Pago conectado |
| `DITTA_DATA_BACKEND` | Vacío = automático; `json` o `supabase` fuerzan el backend |

Supabase requiere `NEXT_PUBLIC_SUPABASE_URL` **y** `SUPABASE_SERVICE_ROLE_KEY`.
La service role key es solo de servidor: no debe exponerse como `NEXT_PUBLIC_*`.

## Tests y build

```bash
npm test          # 152 tests unitarios (Vitest)
npm run build     # build de producción (34 rutas)
```

Cobertura actual de la lógica pura: carrito y totales, moneda ARS, fechas y franjas
GMT-3, disponibilidad semanal, feriados, temas y contraste WCAG, asistente
(incluida baja lógica, disponibilidad y feriados), sesiones firmadas, passwords,
slugs reservados, datos semilla, productos iniciales del alta de tienda, mapeo de
entidades Supabase, selección de backend y validación estática del esquema SQL.

## Persistencia y despliegue

La capa de datos vive en `src/lib/data/`:

| Archivo | Rol |
|---|---|
| `db.ts` | Selecciona el backend una sola vez según el entorno |
| `json-db.ts` | Persistencia local en `.data/db.json` (demo/desarrollo) |
| `supabase-db.ts` | Adaptador de Supabase con la service role key |
| `supabase-mappers.ts` | Conversión entre `snake_case` y las entidades del dominio |
| `inputs.ts` | Contratos de entrada compartidos por ambos backends |

### Modo local (por defecto)

Sin credenciales usa `.data/db.json` y `.data/uploads`, pensado para presupuesto $0
y para probar el flujo completo sin servicios externos.

### Supabase (producción)

1. Crear un proyecto en Supabase y abrir el SQL Editor.
2. Ejecutar `supabase/schema.sql` (tablas, migraciones, RLS, Storage y funciones
   atómicas de pago).
3. Ejecutar `supabase/seed.sql` (tiendas, productos, usuarios y pedidos demo).
4. Definir en el entorno:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

5. Reiniciar la app. El backend y el Storage se eligen solos; no hay cambios de código.

Notas de implementación:

- La confirmación y el fallo de pagos usan las funciones RPC
  `ditta_mark_order_paid` y `ditta_mark_order_failed`, que actualizan pedido,
  stock y turnos en una sola transacción.
- Solo `service_role` puede ejecutar esas funciones; las políticas RLS permiten
  lectura pública únicamente de tiendas y productos activos.
- El esquema incluye `add column if not exists` para actualizar instalaciones
  previas con `availability` y `reserve_on_holidays`.
- Forzar `DITTA_DATA_BACKEND=supabase` sin credenciales falla rápido con un mensaje
  claro en lugar de caer al JSON local.
- `resetDemoData()` solo existe en el backend JSON; en Supabase lanza un error
  explícito porque los datos se administran desde el proyecto.

Otras decisiones de producto:

- Cada tienda conecta su propio `mpAccessToken`; Ditta no cobra comisiones.
- El alta de tiendas queda activa automáticamente; la plataforma puede suspenderlas.
- Instagram quedó oculto en todo el sistema. El dato histórico se conserva en la
  base, pero no se muestra ni se configura desde la interfaz.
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
src/app/            rutas y páginas (tienda, admin, tienda-admin, auth, API)
src/components/     componentes de cliente y UI
src/lib/            lógica de dominio (carrito, fechas, disponibilidad, feriados,
                    temas, asistente, imágenes, almacenamiento, datos)
supabase/           esquema y seed para producción
tests/              suite de Vitest
scripts/            utilidades (checkpoint)
```
