-- Ditta — Migración 2026-12-08
--
-- Agrega la RPC de cancelación iniciada por la tienda. El pedido pasa a
-- `cancelled` y se liberan sus turnos, sin tocar stock ni el uso del cupón
-- (solo se descuentan al confirmar el pago).
--
-- Es idempotente: se puede ejecutar las veces que haga falta.
--
-- Aplicar con:
--   supabase db push --linked

begin;

create or replace function public.ditta_cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status
  from public.orders
  where id = p_order_id
  for update;

  if v_status is null then
    raise exception 'Pedido no encontrado';
  end if;

  if v_status = 'paid' then
    return;
  end if;

  update public.orders
  set status = 'cancelled'
  where id = p_order_id;

  update public.reservations
  set status = 'cancelled'
  where order_id = p_order_id;
end;
$$;

revoke all on function public.ditta_cancel_order(uuid) from public;
grant execute on function public.ditta_cancel_order(uuid) to service_role;

commit;
