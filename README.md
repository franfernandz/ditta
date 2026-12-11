# Ditta — La feria de barrio más grande del mundo

Tiendas online para emprendedores y pequeños comercios. Cada tienda se configura
por completo (catálogo, servicios con turnos, disponibilidad semanal, feriados,
cupones, tema, WhatsApp, imágenes y su propia cuenta de Mercado Pago) y se
administra conversando con Ditta, sin panel clásico.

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


