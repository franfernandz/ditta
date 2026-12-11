-- Ditta — productos digitales
--
-- Agrega el archivo privado del producto (un PDF, planilla, ZIP, etc. de hasta
-- 10 MB) y el snapshot del archivo en cada ítem del pedido para que la compra
-- siga siendo descargable aunque el producto cambie o se archive.
--
-- Ejecutar en el SQL Editor de Supabase o con `supabase db push`.

alter table public.products
  add column if not exists digital_file_name text,
  add column if not exists digital_file_path text,
  add column if not exists digital_file_size integer
    check (digital_file_size is null or digital_file_size > 0),
  add column if not exists digital_file_type text;

alter table public.products
  drop constraint if exists products_type_check;
alter table public.products
  add constraint products_type_check
  check (type in ('product', 'service', 'digital'));

alter table public.order_items
  add column if not exists digital_file_name text,
  add column if not exists digital_file_path text,
  add column if not exists digital_file_size integer,
  add column if not exists digital_file_type text;

-- Bucket privado: la descarga se firma por 60 segundos desde el servidor.
insert into storage.buckets (id, name, public)
values ('ditta-digital', 'ditta-digital', false)
on conflict (id) do update set public = false;

-- El pago confirma el pedido y descuenta stock solo de ítems físicos.
create or replace function public.ditta_mark_order_paid(p_order_id uuid)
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
  set status = 'paid', paid_at = now()
  where id = p_order_id;

  update public.products p
  set stock = greatest(0, p.stock - oi.quantity),
      updated_at = now()
  from public.order_items oi
  where oi.order_id = p_order_id
    and p.id = oi.product_id
    and p.type <> 'digital';

  update public.reservations
  set status = 'confirmed'
  where order_id = p_order_id;

  update public.coupons c
  set used_count = c.used_count + 1,
      updated_at = now()
  from public.orders o
  where o.id = p_order_id
    and c.id = o.coupon_id;
end;
$$;

revoke all on function public.ditta_mark_order_paid(uuid) from public;
grant execute on function public.ditta_mark_order_paid(uuid) to service_role;
