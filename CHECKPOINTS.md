# Checkpoints de seguridad — Ditta

Registro de los puntos de guardado creados durante la implementación del MVP.
Cada checkpoint corresponde a un commit de Git que se puede restaurar con
`git checkout <hash> -- .`.

| Fecha (UTC) | Checkpoint | Commit |
|---|---|---|
| 2026-11-24T00:47:41Z | linea base recuperada tras el corte (TASK-DEV-001) | `a66c853` |
| 2026-11-24T00:49:22Z | suite de tests unitarios (74) y configuracion Vitest | `f8350a8` |
| 2026-11-24T00:50:44Z | documentacion, env de demo y smoke test de runtime | `86775c3` |
| 2026-11-24T00:52:15Z | asistente: edicion de descripciones de productos y servicios (+4 tests) | `7d731d0` |
| 2026-11-24T00:53:28Z | alta de tienda con primeros productos (+7 tests) y docs | `28a0e6c` |
| 2026-11-24T00:53:54Z | verificacion final: 85 tests, build 18 rutas y smoke test | `a07b4e3` |
| 2026-11-24T02:19:50Z | backend Supabase conmutable, mappers, RPC y tests (109) | `daf9516` |
| 2026-11-28T01:53:56Z | CR-002: activacion automatica, tienda-admin, temas, calendario, asistente e imagenes | `da81632` |
| 2026-12-01T01:03:59Z | CR-003: cupones, imágenes solo dispositivo, foto asistida y pedidos $0 | `8b856e0` |
| 2026-12-01T01:25:51Z | Supabase real: esquema, grants, Storage y RPC validados | `eb234b7` |
| 2026-12-02T08:11:14Z | Aislar capa de datos y adaptador Supabase modular | `1469552` |
| 2026-12-04T14:38:53Z | Endurecer autenticacion: scrypt, secreto de sesion y demo fail-closed | `f3d7ec3` |
| 2026-12-05T06:50:51Z | Landing con directorio, mapa, precios, tutorial y trial | `9a28df1` |
| 2026-12-05T07:10:35Z | Landing con paleta de marca | `150f2c6` |
| 2026-12-05T07:18:43Z | Filtros independientes y Premium manual | `aae3613` |
| 2026-12-07T01:59:05Z | Directorio completo en /tiendas | `fff4d5a` |
| 2026-12-07T03:51:38Z | Ditta, cupones de uso único y MiCorreo | `d8496f7` |
| 2026-12-08T16:55:26Z | release v1.0.0: features, changelog y versionado | `216f14d` |
| 2026-12-08T18:44:29Z | release v1.0.1: producción Supabase, migración y verificación | `1b841c0` |
| 2026-12-08T18:47:43Z | release v1.0.2: quitar credenciales demo del login | `01cd557` |
| 2026-12-09T03:06:48Z | release v1.1.0: pedidos, cancelación de transferencias e identidad visual | `83b1c41` |
| 2026-12-10T03:59:04Z | release v1.2.0: OAuth de Mercado Pago, sesiones de 24 h y aislamiento entre tiendas | `18f60b3` |
| 2026-12-10T04:17:28Z | release v1.3.0: dashboard de plataforma, onboarding y seguridad continua | `331e8f7` |
| 2026-12-11T02:08:08Z | cron de retención, conteos de limpieza y documentación operativa | `f3afc9c` |
| 2026-12-11T03:54:19Z | productos digitales y descargas | `5842a00` |
