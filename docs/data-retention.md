# Retención de datos

Política mínima del MVP. Los plazos pueden ajustarse por requisitos legales,
contables o de soporte, pero no deben quedar indefinidos.

| Dato | Dónde vive | Retención | Acción |
|---|---|---|---|
| Sesiones (`public.sessions`) | Supabase | 24 h desde `expires_at` | `npm run prune` |
| Visitas (`public.visits`) | Supabase | 365 días (configurable) | `npm run prune` |
| Pedidos y reservas | Supabase | 5 años o plazo contable aplicable | No se borran automáticamente |
| Cupones | Supabase | Mientras la tienda exista | Archivar/desactivar |
| Productos | Supabase | Mientras la tienda exista | Archivar, no borrar |
| Imágenes | Supabase Storage | Mientras el producto/perfil exista | Limpieza manual |
| Usuarios y tiendas | Supabase | Mientras la cuenta exista | Baja manual |
| Logs de aplicación | Vercel | Según el plan | Exportar si se necesita |
| `.data/db.json` | Solo desarrollo local | No es producción | Se puede borrar |

## Datos personales

- Los pedidos guardan nombre, email y teléfono del comprador. Solo los ve la
  tienda dueña y la plataforma.
- La página pública del pedido se accede por UUID; no listar pedidos en el
  directorio.
- No se guardan tarjetas ni credenciales de pago: Mercado Pago las maneja.
- Los tokens de Mercado Pago y MiCorreo se guardan cifrados (AES-256-GCM).

## Ejecutar la limpieza

```bash
# Informe sin borrar
npm run prune

# Borrar de verdad
node scripts/prune-data.mjs --apply
```

Variables:

- `VISIT_RETENTION_DAYS` (default `365`).
- Con Supabase usa `NEXT_PUBLIC_SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
- Sin Supabase usa `.data/db.json` (desarrollo).

Programar en un cron diario de madrugada, por ejemplo:

```cron
0 4 * * * cd /ruta/ditta && VISIT_RETENTION_DAYS=365 node scripts/prune-data.mjs --apply
```

## Consideraciones

- **No borrar tiendas con pedidos:** el esquema usa `on delete cascade`; borrar
  una tienda eliminaría sus pedidos. Para dar de baja, usar
  `status = "suspended"`.
- **Backups:** Supabase conserva backups según el plan. Verificar que el plazo
  cubra la retención contable antes de reducirla.
- **Exportación:** no hay exportación automática de pedidos; si se necesita un
  reporte comercial, implementarlo antes de purgar datos.
- **Visitas:** son datos agregados sin PII; se pueden reducir a 90 días sin
  impacto legal, pero se pierde histórico de conversión.
