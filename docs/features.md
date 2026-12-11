# Ditta — Features y componentes

- **Versión:** 1.2.0
- **Fecha:** 2026-12-09
- **Estado:** MVP funcional completo

Ditta es una plataforma multi-tienda para emprendedores y pequeños comercios.
Cada tienda tiene catálogo, servicios con turnos, cupones, checkout, pagos,
envíos y un asistente propio llamado **Ditta**. Corre sobre Next.js 15 + React 19
+ TypeScript, con Supabase o JSON local como backend.

---

## 1. Features por área

### 1.1 Comprador / público

| Feature | Dónde | Detalle |
|---|---|---|
| Landing | `/` | Identidad de marca, buscador de tiendas, mapa, tutorial de Ditta, precios y CTA de registro |
| Directorio completo | `/tiendas` | Todas las tiendas activas con filtros por URL (`q`, `categoria`, `provincia`, `barrio`) y mapa |
| Mapa | `/` y `/tiendas` | Leaflet + OpenStreetMap; un marcador por local con fallback determinístico si no hay coordenadas |
| Tienda pública | `/[slug]` | Perfil, catálogo, servicios, WhatsApp, email e Instagram opcional |
| Producto / servicio | `/[slug]/p/[productId]` | Detalle, stock, precio, selector de turno, agregar al carrito; los digitales muestran el archivo y la descarga al pagar |
| Carrito | Drawer global | Persistencia en el navegador, cantidades y totales; los digitales se limitan a 1 |
| Checkout invitado | `/[slug]/checkout` | Sin cuenta, cupón, transferencia o Mercado Pago, envío y pedidos de $0 |
| Pedido | `/[slug]/order/[orderId]` | Estado, ítems, subtotal, descuentos, envío, datos de entrega y descargas digitales al confirmar el pago |
| Instagram | Tienda | Feed opcional si la tienda conectó su token |
| WhatsApp | Tienda | Botón directo con mensaje |
| Visitas | Tienda | Tracking por sesión para la analítica de la tienda |

### 1.2 Admin de tienda (`/admin`)

| Feature | Componente / ruta | Detalle |
|---|---|---|
| Ditta (asistente) | `/admin` + `assistant-chat` | Crea/edita productos y servicios, precios, stock, descripciones, disponibilidad, temas, cupones, feriados y consulta métricas; propone acciones, pide confirmación y permite deshacer |
| Primeros pasos | `/admin` + `onboarding-checklist` | Checklist con progreso: perfil, primer producto, cobros y primera venta |
| Productos | `/admin/products` | Alta, edición, archivo con deshacer, restauración, imagen, stock, precio, disponibilidad semanal y calendario; los digitales suben su archivo |
| Pedidos | `/admin/orders` | Todos los pedidos con contadores y filtros por estado; badge **Digital** / **Digital · Transferencia**; confirma o cancela transferencias pendientes |
| Cupones | `/admin/coupons` | Lista, activa/desactiva, muestra vencimiento y usos; incluye toggle de **uso único** |
| Tema | `/admin/theme` | 10 temas visuales |
| Ajustes | `/admin/settings` | Perfil, slug, dirección, categoría, barrio, provincia, WhatsApp, email, feriados, Mercado Pago (OAuth o token manual), transferencia, MiCorreo y paquete |
| Analítica | `/admin/analytics` | Visitas, ventas, pedidos, importe, estado de pago y acceso a todos los pedidos |

### 1.3 Plataforma (`/tienda-admin`)

| Feature | Detalle |
|---|---|
| Listado de tiendas | Estado, plan, ítems no archivados y datos generales |
| Dashboard | Tiendas activas/premium/suspendidas/nuevas, catálogo, pedidos, facturado y conversión |
| Embudo de activación | Registro → perfil completo → primer producto → primera venta |
| Trial → Premium | Pro sobre el total de tiendas (foto actual) |
| Alta de tienda | Creación manual con dueño opcional y tema |
| Suspender / reactivar | Cambia el estado de la tienda |
| Premium / Pro manual | Activa o quita el plan Pro sin cobro |
| Compatibilidad | `/platform` redirige a `/tienda-admin` |

### 1.4 Autenticación

- Registro de tienda en `/register` con foto opcional y primeros productos.
- Login/logout con sesión persistente en base y roles `platform` y `store`.
- Contraseñas hasheadas con scrypt; sesiones de 24 h con token opaco, hash HMAC y
  revocación en logout.
- Límite de trial aplicado en registro y altas.

### 1.5 Pagos y pedidos

- **Mercado Pago Checkout Pro** por tienda (token propio).
- **OAuth de Mercado Pago:** conexión desde Ajustes con “Conectar con Mercado
  Pago”, state firmado, tokens cifrados y renovación automática del access
  token. El token manual sigue disponible como alternativa.
- **Transferencia bancaria** con alias y descuento porcentual opcional.
- Confirmación de transferencia desde `/admin/orders` con flujo atómico de pago.
- Cancelación de transferencias pendientes: libera turnos sin descontar stock ni
  consumir el cupón.
- Pedidos de **$0** se confirman sin pasarela.
- Webhook de Mercado Pago y sincronización manual del estado.
- Pago simulado en modo demo.
- Descuento de stock, confirmación de turnos y consumo de cupón solo al pagar.
- **Productos digitales:** el archivo privado se entrega por
  `GET /api/orders/[id]/download/[itemId]` solo con el pedido pagado; no
  descuentan stock y un carrito solo digital no cotiza envío.
- Estados: `pending_payment`, `paid`, `failed`, `cancelled`.

### 1.6 Cupones

- Porcentuales o monto fijo en ARS.
- Alcance a toda la tienda o a ítems específicos.
- Vencimiento, límite de usos y activación/desactivación.
- **Uso único** (`maxUses = 1`), configurable desde el admin o pidiéndoselo a Ditta.
- Validación en servidor en checkout y endpoint de previsualización.
- Un solo cupón por pedido; el uso se incrementa al pagar.

### 1.7 Turnos, calendario y feriados

- Servicios con calendario y capacidad por franja.
- Franjas fijas GMT-3: mañana, tarde y noche.
- Disponibilidad semanal por servicio.
- Feriados nacionales argentinos (fijos y móviles: Carnaval y Viernes Santo).
- Cada tienda decide si acepta reservas en feriados.
- Endpoint `/api/slots` para disponibilidad real.

### 1.8 Envíos con Correo Argentino (MiCorreo)

- Configuración por tienda: `customerId`, usuario, contraseña, ambiente test/producción, CP de origen y medidas/peso del paquete.
- Credenciales solo del lado servidor; nunca se exponen al público.
- Cotización en vivo a domicilio (`D`) o retiro en sucursal (`S`).
- Selección de agencias por provincia.
- El servidor **re-cotiza** al crear el pedido; el navegador no define el costo.
- El envío se suma al total después de cupón y descuento por transferencia.
- Importación automática del envío a MiCorreo al confirmar el pago.
- Seguimiento y reintento: si la importación falla no se revierte el pago (sin reintento automático).

### 1.9 Planes y trial

- Trial: máximo **3 productos** y **5 ventas**.
- Ditta Pro: sin límites, activación manual desde plataforma.
- Precios: $10.000 ARS/mes o $100.000 ARS/año.
- La landing muestra el trial y la tabla de precios mensual/anual.
- Tiendas existentes quedan grandfathered en Pro.

### 1.10 Imágenes

- Subida desde dispositivo o cámara (JPG, JPEG, PNG, AVIF hasta 50 MB).
- Vista previa, reemplazo y eliminación.
- Supabase Storage en producción; `.data/uploads` en modo local.
- Foto de perfil en registro y alta de plataforma.
- Archivos digitales (PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, TXT o ZIP de
  hasta 10 MB) en el bucket privado `ditta-digital`; en local, `.data/digital`.

### 1.11 Persistencia y datos

- Backend seleccionable: **JSON local** (`DITTA_DATA_BACKEND=json`) o **Supabase**.
- Repositorio de datos con la misma interfaz para ambos backends.
- Esquema Supabase con RLS, grants por columna, RPC de pago y migraciones incrementales.
- Seed con tiendas, productos, pedidos, cupones y usuarios demo.
- Directorio público con DTO que oculta tokens de Mercado Pago e Instagram.

### 1.12 Calidad y operación

- Vitest: **34 archivos, 431 tests**.
- `npx tsc --noEmit` y `npm run build` sin errores.
- `npm run audit` (0 vulnerabilidades), `npm run verify:supabase`,
  `npm run prune` y `npm run load:smoke`.
- Documentación en `README.md`, `docs/verification.md`, `docs/architecture.md`,
  `docs/security.md`, `docs/data-retention.md` y `docs/post-launch.md`.
- Checkpoints de seguridad con `scripts/checkpoint.sh`.
- Versionado SemVer en `package.json`, `CHANGELOG.md` y `docs/versioning.md`.

---

## 2. Componentes React

### 2.1 `src/components/admin/`

| Componente | Función |
|---|---|
| `assistant-chat.tsx` | Chat de Ditta: propuestas, confirmación, undo y mensajes |
| `onboarding-checklist.tsx` | Primeros pasos con progreso y links a cada sección |
| `product-manager.tsx` | Alta/edición/archivo de productos y servicios |
| `coupon-manager.tsx` | Listado, estado, activación y uso único de cupones |
| `settings-form.tsx` | Perfil, tienda, pagos, transferencia, MiCorreo y paquete |
| `theme-selector.tsx` | Selector de temas |
| `image-uploader.tsx` | Archivo/cámara, preview y borrado |
| `confirm-transfer-button.tsx` | Confirmar transferencia desde el panel de pedidos |
| `cancel-order-button.tsx` | Cancelar una transferencia pendiente |
| `logout-button.tsx` | Cierre de sesión |

### 2.2 `src/components/store/`

| Componente | Función |
|---|---|
| `store-header.tsx` | Cabecera pública de la tienda |
| `product-card.tsx` | Tarjeta de producto/servicio |
| `quick-add-button.tsx` | Agregado rápido desde la grilla |
| `add-to-cart-panel.tsx` | Cantidad, turno y agregar al carrito |
| `date-time-picker.tsx` | Selección de fecha y franja |
| `cart-context.tsx` | Estado global del carrito |
| `cart-button.tsx` | Acceso al carrito |
| `cart-drawer.tsx` | Edición del carrito |
| `checkout-form.tsx` | Datos, cupón, pago, envío, cotización y total |
| `order-actions.tsx` | Pago demo y sincronización de pago |
| `instagram-feed.tsx` | Feed de Instagram |
| `whatsapp-button.tsx` | Contacto por WhatsApp |
| `visit-tracker.tsx` | Registro de visitas |

### 2.3 `src/components/landing/`

| Componente | Función |
|---|---|
| `store-directory.tsx` | Buscador, filtros y grilla de tiendas |
| `store-map.tsx` | Mapa Leaflet |
| `assistant-tutorial.tsx` | Tutorial sticky de Ditta |
| `pricing.tsx` | Tabla de precios mensual/anual |
| `final-cta.tsx` | CTA final de registro |
| `parallax.tsx` | Efecto visual de la landing |

### 2.4 `src/components/auth/` y `src/components/tienda-admin/`

| Componente | Función |
|---|---|
| `login-form.tsx` | Inicio de sesión |
| `register-form.tsx` | Registro con foto y productos iniciales |
| `new-store-form.tsx` | Alta de tienda desde plataforma |
| `store-actions.tsx` | Suspender/reactivar y activar Pro |

---

## 3. Páginas y rutas

| Ruta | Tipo |
|---|---|
| `/` | Landing + directorio resumido |
| `/tiendas` | Directorio completo |
| `/[slug]` | Tienda pública |
| `/[slug]/p/[productId]` | Producto o servicio |
| `/[slug]/checkout` | Checkout |
| `/[slug]/order/[orderId]` | Resultado del pedido |
| `/login` | Login |
| `/register` | Registro de tienda |
| `/admin` | Inicio + Ditta |
| `/admin/orders` | Pedidos |
| `/admin/products` | Productos |
| `/admin/coupons` | Cupones |
| `/admin/theme` | Temas |
| `/admin/settings` | Ajustes |
| `/admin/analytics` | Analítica |
| `/tienda-admin` | Plataforma |
| `/tienda-admin/new` | Alta de tienda |
| `/platform` | Redirección a plataforma |

---

## 4. API

| Método | Ruta |
|---|---|
| `POST` | `/api/assistant` |
| `POST` | `/api/assistant/apply` |
| `POST` | `/api/checkout` |
| `POST` | `/api/coupons/validate` |
| `PATCH` | `/api/coupons/[id]` |
| `POST` | `/api/products` |
| `PATCH`/`DELETE` | `/api/products/[id]` |
| `POST` | `/api/shipping/quote` |
| `GET` | `/api/shipping/agencies` |
| `POST` | `/api/orders/[id]/pay` |
| `POST` | `/api/orders/[id]/sync` |
| `POST` | `/api/orders/[id]/confirm-transfer` |
| `POST` | `/api/orders/[id]/cancel-transfer` |
| `POST` | `/api/webhooks/mercadopago` |
| `POST` | `/api/uploads` |
| `GET` | `/api/uploads/[name]` |
| `POST` | `/api/visits` |
| `GET` | `/api/slots` |
| `PATCH` | `/api/store` |
| `POST` | `/api/auth/login` |
| `POST` | `/api/auth/register` |
| `POST` | `/api/auth/logout` |
| `GET`/`POST`/`PATCH` | `/api/tienda-admin/stores` |

---

## 5. Lógica de dominio (`src/lib`)

| Área | Módulos |
|---|---|
| Ditta / asistente | `assistant.ts` |
| Auth y sesión | `auth.ts`, `session.ts` |
| Catálogo | `product-input.ts`, `cart.ts`, `currency.ts` |
| Cupones | `coupons.ts` |
| Turnos y fechas | `availability.ts`, `slots.ts`, `dates.ts`, `holidays.ts` |
| Planes y trial | `plan.ts`, `trial-server.ts` |
| Onboarding | `onboarding.ts` |
| Métricas de plataforma | `platform-analytics.ts` |
| Ubicaciones y directorio | `locations.ts`, `store-directory.ts`, `store-directory-server.ts` |
| Temas | `themes.ts` |
| Imágenes y storage | `images.ts`, `storage.ts` |
| Mercado Pago | `mercadopago.ts`, `mercadopago-oauth.ts`, `mercadopago-token.ts` |
| Secretos | `secret-box.ts` |
| MiCorreo | `micorreo.ts`, `micorreo-server.ts`, `shipping.ts` |
| Instagram | `instagram.ts` |
| Pedidos | `order-draft.ts` |
| Demo y utilidades | `demo.ts`, `utils.ts`, `types.ts`, `version.ts` |
| Datos | `data/db.ts`, `data/inputs.ts`, `data/repository.ts`, `data/seed.ts`, `data/json-db.ts`, `data/supabase/*` |

---

## 6. Modelo de datos

- **Store**: perfil, ubicación, tema, plan, estado, pagos, transferencia, MiCorreo, paquete.
- **Product**: producto/servicio, precio, stock, imagen, disponibilidad, calendario.
- **Coupon**: código, tipo, alcance, vencimiento, usos, uso único.
- **Order / OrderItem**: cliente, ítems, descuentos, pago, envío y estado.
- **Reservation**: turno por producto, franja y capacidad.
- **User**: rol plataforma o tienda.
- **Visit / Analytics**: visitas, ventas y métricas.
- **ShippingAddress / OrderShipping**: domicilio o sucursal, costo, referencia e importación.

---

## 7. Limitaciones conocidas

- MiCorreo está implementado según el PDF provisto, pero **no se probó contra la API
  real** de Correo Argentino porque requiere credenciales de comercio.
- La importación de envíos no tiene reintento automático; si falla, el pedido sigue
  pagado y queda el log del servidor.
- La activación de Ditta Pro es manual; no hay cobro de suscripción implementado.
- La migración de `supabase/migrations/20261208_micorreo_shipping.sql` (MiCorreo,
  `package_*` y `orders.shipping`) ya está aplicada en el proyecto Supabase actual.
- La migración `supabase/migrations/20261209_order_cancel.sql` (RPC
  `ditta_cancel_order`) también está aplicada.
- En una base nueva, ejecutar `supabase/schema.sql` completo o `supabase db push`.
