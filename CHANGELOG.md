# Changelog

Todos los cambios notables de Ditta. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado
usa [SemVer](https://semver.org/lang/es/).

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
