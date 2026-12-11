# Ditta — MVP

Tiendas online para emprendedores y pequeños comercios. Cada tienda se configura
por completo (catálogo, servicios con turnos, disponibilidad semanal, feriados,
cupones, tema, WhatsApp, imágenes y su propia cuenta de Mercado Pago) y se
administra conversando con Ditta, sin panel clásico.

La landing pública incluye un directorio con buscador por nombre, categoría,
producto, barrio y provincia, mapa de locales con Leaflet + OpenStreetMap,
precios de Ditta Pro, un tutorial sticky de Ditta y un CTA final de registro.
Las tiendas nuevas arrancan con un período de prueba de 3 productos y 5 ventas;
Ditta Pro se activa manualmente desde `/tienda-admin`.

Implementado según `PC-002` (Product Contract) y `DC-001` (Design Contract) del
proceso AerOS Personal, tareas `TASK-DEV-001`, `TASK-DEV-002`, `TASK-DEV-003`
(CR-002) y `TASK-DEV-004` (CR-003).

## Versión

Versión actual: **1.3.0** (2026-12-10). El detalle de features y componentes
está en [`docs/features.md`](docs/features.md), el historial en
[`CHANGELOG.md`](CHANGELOG.md), el esquema de versionado en
[`docs/versioning.md`](docs/versioning.md), la puesta en producción en
[`docs/production.md`](docs/production.md) y las decisiones de arquitectura,
seguridad y backlog post-lanzamiento en
[`docs/architecture.md`](docs/architecture.md),
[`docs/security.md`](docs/security.md) y
[`docs/post-launch.md`](docs/post-launch.md).

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 3
- Supabase para producción (esquema, seed, RLS, Storage y RPC de pago en `supabase/`)
- Persistencia local con JSON para demo (`DITTA_DATA_BACKEND=json`)
- Mercado Pago Checkout Pro (por tienda)
- Leaflet + OpenStreetMap para el mapa del directorio (sin API key)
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

> En producción **rotar estas contraseñas** antes de abrir el sitio:
> `node scripts/set-password.mjs admin@ditta.app` (y lo mismo para cada cuenta).

## Recorrido funcional

- **Landing:** `/` con buscador de tiendas, mapa por barrio/provincia, tutorial
  sticky, tabla de precios de Ditta Pro y CTA final de registro.
- **Directorio completo:** `/tiendas` con todas las tiendas activas, filtros
  compartibles por URL (`q`, `categoria`, `provincia`, `barrio`) y mapa.
- **Tienda:** `/demo` y `/estudio-luna` (perfil, catálogo, WhatsApp y email opcional).
- **Producto:** `/demo/p/prod-taza`.
- **Servicio con turnos:** `/demo/p/prod-consultoria` (fecha y hora en GMT-3, con
  disponibilidad por día y franja).
- **Carrito y checkout invitado:** sin crear cuenta, con cupón de descuento y
  confirmación directa si el total queda en $0.
- **Resultado del pedido:** `/demo/order/[orderId]` con subtotal, descuento y total.
- **Admin de tienda:** `/admin` (pedidos, productos, cupones, tema, configuración,
  analítica, Ditta).
- **Ditta:** crea productos y servicios (incluso a $0), edita precio, stock,
  descripción, disponibilidad y calendario, archiva ítems con deshacer, crea y
  desactiva cupones, habilita o deshabilita reservas en feriados, aplica temas y
  reporta visitas y ventas. Al crear un ítem pregunta si se quiere cargar una foto
  y ofrece tomarla con la cámara o elegirla del dispositivo.
- **Cupones:** `/admin/coupons` lista código, descuento, alcance, vencimiento, usos
  y estado; permite desactivarlos o reactivarlos. La creación se hace desde
  Ditta. Admite cupones de uso único (una sola compra).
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

## Directorio, mapa y planes

### Directorio público

- Cada tienda guarda `category`, `neighborhood`, `province`, `latitude` y
  `longitude` (estas dos últimas opcionales).
- La landing (`/`) lista solo tiendas activas. El buscador filtra por nombre,
  categoría, producto, barrio y provincia, sin distinguir mayúsculas ni acentos.
- Cada criterio funciona por separado: se puede filtrar solo por categoría, solo
  por provincia o solo por barrio, y combinarlos si se quiere. El comodín “Todos”
  no cuenta como filtro.
- La landing muestra hasta 6 tarjetas y, si hay más tiendas activas, ofrece “Ver
  todas las Dittas” hacia `/tiendas`, conservando los filtros vigentes.
- `/tiendas` lista el directorio completo y lee los filtros iniciales desde
  `?q=`, `?categoria=`, `?provincia=` y `?barrio=`.
- Al elegir una provincia o un barrio —o al escribir una zona en el buscador— se
  muestra un mapa Leaflet con OpenStreetMap y un marcador por local.
- Si una tienda no cargó coordenadas, el mapa usa el centro de su provincia con un
  desplazamiento determinístico para que los marcadores no se superpongan.
- El DTO público del directorio solo expone datos de vidriera: nunca tokens de
  Mercado Pago o Instagram.

### Período de prueba y Ditta Pro

- Las tiendas nuevas arrancan en `plan = trial`: hasta **3 productos** (los
  archivados no cuentan) y **5 ventas** (pagadas o pendientes de pago).
- El servidor aplica el límite en `POST /api/products`, en las altas/restauraciones
  de Ditta y en `POST /api/checkout`. Al superarlo responde `403` con un
  mensaje que invita a pasar a Ditta Pro.
- El alta de tienda también limita la carga inicial a 3 productos.
- Ditta Pro cuesta **$10.000 ARS/mes** o **$100.000 ARS/año** y quita los límites.
- La landing comunica el trial con un acento animado (respeta
  `prefers-reduced-motion`) y la tabla de precios permite alternar mensual/anual.
- La activación de Pro es manual desde `/tienda-admin`; no hay cobro real
  implementado. Las tiendas existentes quedan grandfathered como `pro` al migrar.
- Desde `/tienda-admin` el administrador de la plataforma puede activar o quitar
  **Premium** (plan Pro) sin suscripción, por ejemplo para sorteos o cuentas que
  decida bonificar. El cambio se aplica al instante en la tienda.
- `/admin/settings` muestra el plan y el uso actual (`productos/3`, `ventas/5`).

### Paleta de marca

- La landing pública usa la identidad de Ditta con `#F887DE` (rosa) y `#DDFFF7`
  (menta) como colores principales, apoyados en tonos de tinta y superficies
  derivados.
- Los tokens `--brand-*` viven en `src/app/globals.css` y se aplican con clases
  scoped bajo `.landing` (`brand-card`, `brand-chip`, `btn-brand`, `btn-mint`,
  `brand-icon`, etc.). Las tiendas públicas y los paneles de administración
  conservan su propio tema y no heredan esta paleta.

## Imágenes

- Las imágenes nuevas se cargan solo desde el dispositivo: archivo o cámara. No se
  ofrece un campo de URL; las URLs ya guardadas se siguen mostrando.
- Formatos permitidos: JPG, JPEG, PNG o AVIF de hasta 50 MB, con vista previa,
  reemplazo y opción de quitar.
- En producción se guardan en el bucket público `ditta-images` de Supabase
  Storage; el servidor sube con la service role key.
- En la demo local se guardan en `.data/uploads` y se sirven desde
  `/api/uploads/[name]`.
- La foto de perfil también puede cargarse al registrarse o desde el alta de
  plataforma. Si la subida falla, la tienda se crea igual y la foto se puede
  reintentar desde Ajustes.

## Cupones y pedidos gratuitos

- Cada tienda define cupones con código único, descuento porcentual o monto fijo en
  ARS, alcance a toda la tienda o a ítems específicos, vencimiento y límite de usos.
- Un cupón puede marcarse como **de uso único**: se habilita desde `/admin/coupons`
  o pidiéndoselo a Ditta (“de un solo uso”, “una sola compra”). Se agota después de
  la primera compra pagada.
- Se crean desde Ditta; se listan, activan, desactivan y cambian a uso único en
  `/admin/coupons`.
- El checkout valida el cupón en el servidor, muestra subtotal, descuento y total, y
  rechaza cupones inexistentes, inactivos, vencidos, agotados o fuera de alcance.
- Un pedido admite un solo cupón. El uso se incrementa solo cuando el pedido queda
  pagado.
- Los productos y servicios pueden costar $0. Si el total es $0, el pedido se
  confirma sin Mercado Pago, descuenta stock, confirma turnos y queda pagado.

## Transferencias bancarias

- Cada tienda puede configurar un alias y un descuento porcentual opcional desde
  `/admin/settings`.
- Si hay alias, el checkout muestra la opción de transferencia. Al elegirla, el
  comprador ve el total con el descuento aplicado y el alias de la tienda.
- El descuento por transferencia se calcula sobre el total después del cupón.
- El pedido queda pendiente de pago y el stock no se descuenta hasta que la tienda
  confirma la transferencia desde `/admin/orders`.
- La tienda también puede cancelar una transferencia pendiente; se liberan los
  turnos sin descontar stock ni consumir el cupón.
- La confirmación es exclusiva del dueño de la tienda y usa el mismo flujo atómico
  de pago que Mercado Pago.

## Envíos con Correo Argentino (MiCorreo)

- Antes de usar la integración, aplicá las migraciones de `supabase/schema.sql`
  en el SQL Editor de Supabase (agregan `mi_correo_*`, `package_*` y `shipping`).
  Sin ellas, el resto del panel sigue funcionando, pero no se puede guardar la
  configuración de MiCorreo ni cotizar envíos.
- Cada tienda puede conectar su cuenta de MiCorreo desde `/admin/settings` con
  `customerId`, usuario, contraseña, ambiente (test o producción), código postal de
  origen y las medidas/peso del paquete por defecto.
- Las credenciales se guardan en la base y solo las usa el servidor; nunca se
  incluyen en el catálogo público ni en el HTML del checkout.
- Si la integración está habilitada, el checkout pide provincia, código postal,
  dirección o sucursal y cotiza en vivo con `POST /api/shipping/quote`. El costo del
  envío elegido se suma al total después de cupón y descuento por transferencia.
- Al confirmar el pedido, el servidor vuelve a cotizar y usa **su** importe, no el
  que envió el navegador.
- Para retiro en sucursal se eligen las agencias de la provincia con
  `GET /api/shipping/agencies`.
- Cuando el pago queda confirmado (Mercado Pago, webhook, transferencia o pago
  simulado en demo), el servidor importa el envío a MiCorreo con
  `POST /shipping/import`. El pedido muestra la dirección, la sucursal y el estado
  de importación.
- Si la importación falla, el pago no se revierte: queda registrado en logs para
  reintentar.

## API principal

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/slots?productId=&date=` | Franjas disponibles en GMT-3, feriados y días deshabilitados |
| `POST` | `/api/visits` | Registro de visita por tienda |
| `POST` | `/api/checkout` | Crea el pedido, valida cupón y envío, aplica descuentos o inicia Mercado Pago |
| `POST` | `/api/shipping/quote` | Cotiza envíos de MiCorreo a domicilio o sucursal |
| `GET` | `/api/shipping/agencies` | Lista sucursales de Correo Argentino por provincia |
| `POST` | `/api/orders/[id]/confirm-transfer` | Confirma una transferencia recibida y marca el pedido como pagado |
| `POST` | `/api/orders/[id]/cancel-transfer` | Cancela una transferencia pendiente y libera sus turnos |
| `POST` | `/api/coupons/validate` | Previsualiza el descuento de un cupón sobre el carrito |
| `PATCH` | `/api/coupons/[id]` | Activa o desactiva un cupón de la tienda |
| `POST` | `/api/assistant` | Interpreta el pedido a Ditta (productos, cupones, métricas) |
| `POST` | `/api/assistant/apply` | Aplica la acción confirmada y devuelve el undo |
| `PATCH` | `/api/store` | Configuración de la tienda y feriados |
| `POST/PATCH` | `/api/products`, `/api/products/[id]` | Catálogo, disponibilidad e imagen del ítem |
| `POST` | `/api/uploads` | Subida de imágenes (tienda o plataforma autenticada) |
| `GET` | `/api/uploads/[name]` | Sirve imágenes del modo demo local |
| `POST` | `/api/auth/login`, `/api/auth/register`, `/api/auth/logout` | Sesiones |
| `GET/POST/PATCH` | `/api/tienda-admin/stores` | Supervisión de tiendas |
| `POST` | `/api/webhooks/mercadopago` | Confirmación de pago y descuento de stock |
| `GET` | `/api/cron/prune` | Limpieza diaria de sesiones vencidas y visitas fuera de retención (`CRON_SECRET`) |

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_APP_URL` | URL base para retornos de Mercado Pago |
| `NEXT_PUBLIC_SUPABASE_URL` | Proyecto Supabase (producción y Storage) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública de Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave de servidor de Supabase (datos y Storage) |
| `PLATFORM_ADMIN_EMAIL` / `PLATFORM_ADMIN_PASSWORD` | Dueño de plataforma |
| `STORE_ADMIN_PASSWORD` | Contraseña inicial de las tiendas demo |
| `SESSION_SECRET` | HMAC-SHA256 de los identificadores de sesión persistidos. Obligatorio en producción, mínimo 32 caracteres; rotarlo cierra todas las sesiones |
| `CRON_SECRET` | Autoriza `/api/cron/prune`; sin él la ruta responde 503 |
| `VISIT_RETENTION_DAYS` | Días de retención de visitas anónimas (default `365`) |
| `DITTA_DEMO_MODE` | `true` permite checkout sin Mercado Pago conectado. En producción está desactivado salvo que se indique `true` |
| `DITTA_DATA_BACKEND` | Vacío = automático; `json` o `supabase` fuerzan el backend |

Supabase requiere `NEXT_PUBLIC_SUPABASE_URL` **y** `SUPABASE_SERVICE_ROLE_KEY`.
La service role key es solo de servidor: no debe exponerse como `NEXT_PUBLIC_*`.

## Tests y build

```bash
npm test          # 393 tests unitarios (Vitest)
npm run build     # build de producción (44 rutas)
```

Cobertura actual de la lógica pura: carrito y totales, moneda ARS, fechas y franjas
GMT-3, disponibilidad semanal, feriados, cupones (vigencia, alcance, descuento y
estados), temas y contraste WCAG, Ditta (incluida baja lógica, disponibilidad,
feriados, cupones y productos gratis), sesiones persistentes de 24 horas y su
expiración/revocación, hashing scrypt con
migración de hashes anteriores, modo demo fail-closed, slugs reservados, datos
semilla, productos iniciales del alta de tienda, mapeo de entidades Supabase,
selección de backend, validación del esquema SQL, límites del período de prueba,
ubicaciones/provincias, envíos de MiCorreo (provincias, códigos postales, paquete,
direcciones y configuración) y filtros del directorio de tiendas. El esquema,
las políticas RLS, el seed, Storage y las RPC de pago también se probaron contra un
proyecto Supabase real (`docs/verification.md`, Etapa 5).

## Persistencia y despliegue

La capa de datos vive en `src/lib/data/` y sigue un esquema de puerto y
adaptadores:

| Archivo | Rol |
|---|---|
| `db.ts` | Composition root: elige el adaptador una sola vez según el entorno |
| `repository.ts` | Puerto `DataRepository`: contrato que consume toda la app |
| `json-db.ts` | Adaptador local en `.data/db.json`; implementa `DataRepository` |
| `supabase/` | Adaptador Supabase modular: `client.ts`, `stores.ts`, `products.ts`, `coupons.ts`, `orders.ts`, `reservations.ts`, `analytics.ts`, `users.ts`, `storage.ts` |
| `supabase-mappers.ts` | Conversión entre `snake_case` y las entidades del dominio |
| `inputs.ts` | Contratos de entrada compartidos por ambos backends |

La aplicación importa siempre desde `@/lib/data/db`, que expone el mismo
`DataRepository` sin revelar el backend activo. Las consultas PostgREST viven
solo en `src/lib/data/supabase/`; el armado de pedidos (stock, turnos, cupón y
totales) es una función pura en `src/lib/order-draft.ts` que ambos adaptadores
comparten.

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

Con el CLI vinculado al proyecto, las migraciones y la verificación se hacen así:

```bash
supabase db push --linked          # aplica migraciones pendientes
node scripts/verify-supabase.mjs   # valida esquema, RPC, Storage y acceso anónimo
```

La migración `supabase/migrations/20261208_micorreo_shipping.sql` (MiCorreo,
paquete y `orders.shipping`) y la migración
`supabase/migrations/20261209_order_cancel.sql` (cancelación de pedidos) ya están
aplicadas en el proyecto actual y son idempotentes. El checklist completo de
go-live está en [`docs/production.md`](docs/production.md).

Notas de implementación:

- La confirmación y el fallo de pagos usan las funciones RPC
  `ditta_mark_order_paid` y `ditta_mark_order_failed`, que actualizan pedido,
  stock, turnos y uso del cupón en una sola transacción.
- La cancelación iniciada por la tienda usa `ditta_cancel_order`, que libera los
  turnos sin descontar stock ni consumir el cupón.
- Solo `service_role` puede ejecutar esas funciones; las políticas RLS permiten
  lectura pública únicamente de tiendas y productos activos.
- El esquema incluye `add column if not exists` para actualizar instalaciones
  previas con `availability`, `reserve_on_holidays`, `subtotal_cents`,
  `discount_cents`, `coupon_id`, `coupon_code`, `category`, `neighborhood`,
  `province`, `latitude`, `longitude`, `plan`, `shipping`, `mi_correo_*` y las
  medidas del paquete (`package_*`).
- Forzar `DITTA_DATA_BACKEND=supabase` sin credenciales falla rápido con un mensaje
  claro en lugar de caer al JSON local.
- `resetDemoData()` solo existe en el backend JSON; en Supabase lanza un error
  explícito porque los datos se administran desde el proyecto.

Otras decisiones de producto:

- Cada tienda conecta su propio `mpAccessToken`; Ditta no cobra comisiones.
- Cada tienda puede ofrecer transferencia con alias y descuento propios. El pago se
  confirma o cancela manualmente desde `/admin/orders`.
- El alta de tiendas queda activa automáticamente; la plataforma puede suspenderlas.
- Instagram quedó oculto en todo el sistema. El dato histórico se conserva en la
  base, pero no se muestra ni se configura desde la interfaz.
- Los cupones son por tienda, con un solo cupón por pedido y sin acumulación.
- Un cupón de uso único se agota con la primera compra pagada; el resto usa el
  límite de usos configurado.
- Los envíos usan la cuenta de MiCorreo de cada tienda. Ditta no intermedia el
  costo ni el seguimiento.
- Los pedidos con total $0 se confirman sin Mercado Pago y quedan pagados.
- `DITTA_DEMO_MODE=true` simula el pago para probar el MVP sin Mercado Pago. En
  producción el modo demo es fail-closed: sin la variable explícita, el checkout
  exige Mercado Pago o transferencia configurados.
- Los accesos de demostración solo se muestran en el formulario de login durante
  el desarrollo; nunca en producción.
- Las contraseñas se guardan con scrypt y salt aleatorio. Los hashes SHA-256 del
  esquema anterior se migran automáticamente al iniciar sesión.
- Las sesiones son persistentes y duran 24 horas: la cookie lleva un token opaco y
  la base guarda solo su HMAC. Cerrar sesión elimina la fila y revoca el token.
- El período de prueba se aplica en el servidor, no solo en la landing. Las tiendas
  existentes quedan en Pro para no cortar ventas al actualizar.
- Ditta Pro se activa manualmente desde `/tienda-admin`; el cobro real queda fuera
  de esta etapa.

## Checkpoints de seguridad

Cada etapa completada se guarda con un commit y queda registrada en
`CHECKPOINTS.md`:

```bash
./scripts/checkpoint.sh "descripción de la etapa"
```

Para restaurar una etapa: `git checkout <hash> -- .`

## Estructura

```
src/app/            rutas y páginas (landing, tienda, admin, tienda-admin, auth, API)
src/components/     componentes de cliente y UI (incluye src/components/landing/)
src/lib/            lógica de dominio (carrito, fechas, disponibilidad, feriados,
                    temas, Ditta, imágenes, almacenamiento, plan, ubicaciones,
                    directorio y datos)
supabase/           esquema y seed para producción
tests/              suite de Vitest
scripts/            utilidades (checkpoint)
```
