-- Índices para el dashboard de plataforma y consultas por tienda.
-- Las consultas actuales filtran por store_id y ordenan o agrupan por estado,
-- fecha o turno. Los índices simples de store_id ya existen; estos compuestos
-- evitan scans cuando crezca el volumen.

create index if not exists orders_store_created_idx
  on public.orders (store_id, created_at desc);

create index if not exists orders_store_status_idx
  on public.orders (store_id, status);

create index if not exists visits_store_created_idx
  on public.visits (store_id, created_at);

create index if not exists reservations_store_slot_idx
  on public.reservations (store_id, slot_start);
