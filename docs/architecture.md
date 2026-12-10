# Arquitectura y escalabilidad

Estado medido: 2026-12-10. Este documento registra la arquitectura vigente y
los umbrales acordados para sumar infraestructura. La regla es no agregar
piezas (Redis, colas, servicios) hasta que un número concreto lo justifique.

## Estado actual

- **Aplicación:** monolito Next.js 15 (App Router) desplegable en Vercel, con
  18 páginas y 27 route handlers.
- **Datos:** Supabase Postgres + Storage. La aplicación accede solo desde el
  servidor con la service role key; el navegador nunca la recibe.
- **Capa de datos:** `DataRepository` con dos adaptadores intercambiables
  (`src/lib/data/json-db.ts` y `src/lib/data/supabase/`). Las páginas y rutas
  no conocen el backend.
- **Sesiones:** tabla `public.sessions` con token opaco hasheado (24 h).
- **Sin caché externa ni colas:** todas las operaciones son síncronas.
- **Bundle compartido:** ~103 kB de JS (build de 2026-12-10).
- **Índices relevantes:** `store_id` en products/coupons/orders/visits,
  `(product_id, slot_start)` en reservations, `expires_at` en sessions. La
  migración `20261212_analytics_indexes.sql` agrega índices compuestos para
  pedidos, visitas y reservas por tienda.

## Responsabilidades por módulo

| Módulo | Responsabilidad | Señal de sobrecarga |
|---|---|---|
| `src/lib/data/*` | Persistencia y reglas de armado de pedidos | `json-db.ts` ~820 líneas; dividir por entidad si supera ~900 |
| `src/lib/assistant.ts` + `api/assistant/apply` | Intención, propuesta y aplicación de cambios | Ya en ~700 y ~530 líneas; extraer acciones por dominio |
| `src/components/store/checkout-form.tsx` | Checkout, envío, cupón y pago | ~1100 líneas; dividir pasos si se agregan medios de pago |
| `src/components/admin/settings-form.tsx` | Perfil, pagos, MiCorreo, envío | ~840 líneas; separar por secciones |
| `src/lib/shipping.ts` + `micorreo.ts` | Cotización y logística | Extraer si aparece un segundo proveedor |
| `src/app/api/*` | Validación, autorización y respuesta HTTP | No debe acumular reglas de negocio |

No hay módulos que hoy justifiquen un servicio independiente. El primer
candidato sería logística (MiCorreo) si se suma otro correo, o notificaciones
si se agregan emails/WhatsApp masivos.

## Decisiones

| Tema | Decisión | Motivo | Cuándo revisar |
|---|---|---|---|
| Microservicios | No extraer | Un solo equipo, bajo tráfico, despliegue simple | Dolor real de despliegue o equipos separados |
| Redis | No incorporar | Postgres cubre lecturas actuales; no hay sesiones en memoria | p95 de lecturas > 500 ms o > 100 req/s sostenidos |
| Colas / async | No incorporar | Webhook y email síncronos alcanzan | Webhook > 2 s p95 o emails que bloqueen respuestas |
| Buscador dedicado | No incorporar | Directorio en memoria con filtros | > 2.000 tiendas o búsqueda > 300 ms |
| Búsqueda en Postgres | Plan B | `pg_trgm`/full-text sin servicio nuevo | Cuando el directorio deje de entrar cómodo en memoria |

## Medición

- **Carga:** `npm run load:smoke` contra staging (`BASE_URL`, `CONCURRENCY`,
  `DURATION`). Reporta RPS y p50/p95/p99. No reemplaza k6/Artillery.
- **Base:** logs y métricas de Supabase (slow queries, conexiones, tamaño).
- **Aplicación:** logs de Vercel y errores 5xx. No hay APM todavía.
- **Producto:** dashboard de `/tienda-admin` (tiendas, catálogo, pedidos,
  conversión y embudo).

## Umbrales para revisar arquitectura

| Métrica | Umbral | Acción |
|---|---|---|
| p95 de páginas públicas | > 500 ms | Revisar consultas, caché de directorio |
| p95 de checkout | > 1 s | Perfilar Supabase y serialización |
| Visitas/día | > 50.000 | Agregados diarios o vista materializada |
| Pedidos/día | > 1.000 | Índices, colas para post-pago |
| Tiendas activas | > 2.000 | Buscador en Postgres |
| Webhook MP p95 | > 2 s | Cola de reconciliación |
| Tamaño de `visits` | > 5 M filas | Retención más agresiva o tabla agregada |

## Costos

Revisión mensual manual:

- plan de Supabase (almacenamiento, egress, backups);
- Vercel (funciones, bandwidth, builds);
- comisión de Mercado Pago;
- Storage de imágenes y su crecimiento;
- correo/WhatsApp si se integra.

No hay medición automática de costos por tienda. Si el margen se ajusta, el
primer paso es atribuir Storage y emails por tienda antes de cambiar de plan.
