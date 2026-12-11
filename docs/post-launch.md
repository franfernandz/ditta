# Backlog post-lanzamiento (secciones 13–16)

Estas mejoras son importantes, pero **no bloquean el lanzamiento** si los
controles P0/P1 de `docs/verification.md` están aprobados. Este documento separa
lo que ya está hecho de lo que queda planificado y con qué señal se prioriza.

Leyenda: **Hecho** · **Parcial** · **Pendiente**.

## 13. Arquitectura y escalabilidad futura

| Ítem | Estado | Evidencia / plan |
|---|---|---|
| Medir crecimiento de consultas y operaciones | Parcial | `npm run load:smoke` + logs de Supabase/Vercel. Sin APM todavía. |
| Identificar módulos con demasiadas responsabilidades | Hecho | Tabla en `docs/architecture.md` (checkout, settings, asistente, data layer). |
| Evaluar extracción de servicios | Hecho | Decisión: no extraer; triggers documentados. |
| Evaluar Redis | Hecho | No ahora: Postgres cubre el tráfico; revisar con p95 > 500 ms o > 100 req/s. |
| Optimizar búsqueda si crece el catálogo | Hecho (decisión) | Directorio en memoria; migrar a `pg_trgm`/full-text con > 2.000 tiendas. |
| Colas de procesamiento | Hecho (decisión) | No ahora; trigger: webhook > 2 s p95 o emails que bloqueen respuestas. |
| Procesamiento asíncrono | Hecho (decisión) | `afterOrderPaid` sigue síncrono; mismo trigger que colas. |
| Revisar costo de infraestructura | Proceso | Checklist mensual en `docs/architecture.md`. |

## 14. Experiencia comercial

| Ítem | Estado | Evidencia / plan |
|---|---|---|
| Mejorar onboarding de vendedores | Hecho | Checklist “Primeros pasos” en `/admin` con progreso y links. |
| Tutoriales y ayuda contextual | Parcial | Tutorial del asistente en la landing + checklist contextual. Falta tour guiado in-app. |
| Medir vendedores que completan su tienda | Hecho | Embudo “Perfil completo” en `/tienda-admin`. |
| Medir vendedores que publican su primer producto | Hecho | Embudo “Primer producto”. |
| Medir conversión de visitas a compras o reservas | Parcial | Conversión visitas → pedidos pagados en `/tienda-admin`. Reservas atribuidas a visitas: pendiente. |
| Analizar búsquedas de compradores | Pendiente | Requiere registrar consultas del directorio (tabla `search_queries` o log). |
| Mejorar recomendaciones y descubrimiento | Pendiente | Hoy: directorio con filtros por categoría/zona/producto. |
| Herramientas promocionales | Parcial | Cupones ya disponibles. Destacados/campañas cuando haya demanda. |

## 15. Administración y analítica

| Ítem | Estado | Evidencia / plan |
|---|---|---|
| Dashboard de actividad general | Hecho | `/tienda-admin`: tiendas, catálogo, pedidos, facturado y embudo. |
| Métricas de vendedores activos | Hecho | “Con catálogo publicado” y tiendas nuevas en 30 días. |
| Métricas de productos publicados | Hecho | Ítems activos vs. totales. |
| Seguimiento de órdenes y reservas | Hecho (agregado) | Pagados, pendientes y turnos próximos. Listado global: pendiente. |
| Análisis de conversión | Hecho | Visitas únicas → pedidos pagados (por tienda y agregada). |
| Seguimiento de Trial a Premium | Parcial | Foto actual Pro/total. Cohortes históricas requieren registrar cambios de plan. |
| Reportes comerciales | Pendiente | Export CSV de tiendas/pedidos y reporte mensual. |
| Soporte y resolución de incidencias | Pendiente | No hay mesa de ayuda; hoy se resuelve por contacto directo. |

## 16. Seguridad continua

| Ítem | Estado | Evidencia / plan |
|---|---|---|
| Auditorías periódicas de dependencias | Hecho | `npm run audit`; al 2026-12-10: 0 vulnerabilidades. |
| Actualización de Next.js y paquetes | Parcial | Vitest 5, Vite 8, PostCSS 8.5.34 y `zod` eliminado. Next 16 en ventana planificada. |
| Pruebas automatizadas de autorización | Hecho | `tests/authorization.test.ts` (16 casos cross-tenant, rol y webhook). |
| Pruebas de regresión | Hecho | Suite completa en `npm test`. |
| Revisiones periódicas de permisos | Proceso | Checklist trimestral en `docs/security.md`. |
| Pruebas de carga progresivas | Herramienta lista | `npm run load:smoke`; ejecutar en staging antes de releases grandes. |
| Políticas de retención de datos | Hecho | `docs/data-retention.md`; `npm run prune` (dry-run) y cron diario `/api/cron/prune` en `vercel.json`. |
| Auditoría externa | Pendiente | Evaluar cuando la escala y el negocio lo justifiquen. |

## Qué haría antes de lanzar (no bloqueante)

1. Rotar las contraseñas demo/plataforma en Supabase.
2. Cargar `CRON_SECRET` en producción y verificar la primera ejecución de
   `/api/cron/prune` (ya programado en `vercel.json` a las 04:00 UTC).
3. Ejecutar `load:smoke` una vez contra staging.
4. Planificar el salto a Next.js 16 en una ventana con regresión completa.
