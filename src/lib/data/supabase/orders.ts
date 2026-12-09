import type { SupabaseClient } from "@supabase/supabase-js";
import type { Order, OrderShipping, PaymentMethod, Product } from "@/lib/types";
import type { CheckoutItemInput, CustomerInput, ShippingSelection } from "../inputs";
import { buildOrderDraft, reservationSlotKey } from "@/lib/order-draft";
import {
  mapOrder,
  mapProduct,
  toOrderItemRow,
  toReservationRow,
  type OrderRow,
  type ProductRow,
} from "../supabase-mappers";
import { ensure, getClient } from "./client";
import { getCouponByCode } from "./coupons";

export async function listOrders(storeId: string): Promise<Order[]> {
  const { data, error } = await getClient()
    .from("orders")
    .select("*, order_items(*)")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  ensure(error, "No pudimos leer los pedidos.");
  return ((data ?? []) as OrderRow[]).map(mapOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await getClient()
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el pedido.");
  return data ? mapOrder(data as OrderRow) : null;
}

async function countTakenSlots(
  db: SupabaseClient,
  products: Map<string, Product>,
  items: CheckoutItemInput[],
): Promise<Map<string, number>> {
  const slots = new Map<string, { productId: string; slotStart: string }>();

  for (const item of items) {
    const product = products.get(item.productId);

    if (
      product?.type === "service" &&
      product.calendarEnabled &&
      item.slotStart
    ) {
      slots.set(reservationSlotKey(product.id, item.slotStart), {
        productId: product.id,
        slotStart: item.slotStart,
      });
    }
  }

  const entries = await Promise.all(
    [...slots.entries()].map(async ([key, slot]) => {
      const { count, error } = await db
        .from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("product_id", slot.productId)
        .eq("slot_start", slot.slotStart)
        .in("status", ["selected", "confirmed"]);

      ensure(error, "No pudimos verificar la disponibilidad.");
      return [key, count ?? 0] as const;
    }),
  );

  return new Map(entries);
}

export async function createOrder(
  storeId: string,
  customer: CustomerInput,
  items: CheckoutItemInput[],
  couponCode?: string | null,
  paymentMethod: PaymentMethod = "mercadopago",
  shipping?: ShippingSelection | null,
): Promise<Order> {
  if (items.length === 0) throw new Error("El carrito está vacío");

  const db = getClient();
  const productIds = [...new Set(items.map((item) => item.productId))];
  const { data: productRows, error: productsError } = await db
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .in("id", productIds);

  ensure(productsError, "No pudimos leer el catálogo.");

  const products = new Map(
    ((productRows ?? []) as ProductRow[]).map((row) => {
      const product = mapProduct(row);
      return [product.id, product] as const;
    }),
  );

  const { data: storeRow, error: storeError } = await db
    .from("stores")
    .select("reserve_on_holidays, transfer_alias, transfer_discount_percent")
    .eq("id", storeId)
    .maybeSingle();

  ensure(storeError, "No pudimos leer la tienda.");
  const storeSettings = storeRow as {
    reserve_on_holidays: boolean | null;
    transfer_alias: string | null;
    transfer_discount_percent: number | null;
  } | null;
  const reserveOnHolidays = storeSettings?.reserve_on_holidays ?? true;

  const coupon = couponCode?.trim()
    ? await getCouponByCode(storeId, couponCode)
    : null;

  const takenBySlot = await countTakenSlots(db, products, items);

  const draft = buildOrderDraft({
    storeId,
    reserveOnHolidays,
    products,
    items,
    coupon,
    couponCode,
    paymentMethod,
    transferAlias: storeSettings?.transfer_alias,
    transferDiscountPercent: storeSettings?.transfer_discount_percent ?? 0,
    shipping: shipping ?? null,
    takenBySlot,
  });

  const { data: orderRow, error: orderError } = await db
    .from("orders")
    .insert({
      store_id: storeId,
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
      subtotal_cents: draft.subtotalCents,
      discount_cents: draft.discountCents,
      transfer_discount_cents: draft.transferDiscountCents,
      transfer_discount_percent: draft.transferDiscountPercent,
      transfer_alias: draft.transferAlias,
      total_cents: draft.totalCents,
      coupon_id: draft.coupon?.id ?? null,
      coupon_code: draft.coupon?.code ?? null,
      payment_method: draft.paymentMethod,
      status: "pending_payment",
      mp_preference_id: null,
      mp_payment_id: null,
      delivery_notes: customer.deliveryNotes ?? null,
      // Solo se envía la columna si hay envío. Así el checkout sigue
      // funcionando en bases creadas antes de la integración con MiCorreo.
      ...(draft.shipping ? { shipping: draft.shipping } : {}),
      paid_at: null,
    })
    .select("*")
    .single();

  ensure(orderError, "No pudimos crear el pedido.");

  const orderId = (orderRow as OrderRow).id;

  const cleanup = async () => {
    await db.from("orders").delete().eq("id", orderId);
  };

  if (draft.reservations.length > 0) {
    const { error: reservationsError } = await db
      .from("reservations")
      .insert(
        draft.reservations.map((reservation) => ({
          ...toReservationRow(reservation),
          order_id: orderId,
        })),
      );

    if (reservationsError) {
      await cleanup();
      throw new Error(reservationsError.message);
    }
  }

  const itemRows = draft.items.map((item) => ({
    ...toOrderItemRow(item),
    order_id: orderId,
  }));

  const { error: itemsError } = await db.from("order_items").insert(itemRows);

  if (itemsError) {
    await cleanup();
    throw new Error(itemsError.message);
  }

  if (draft.totalCents === 0) {
    return markOrderPaid(orderId);
  }

  return mapOrder({ ...(orderRow as OrderRow), order_items: itemRows });
}

export async function setOrderPreference(
  id: string,
  preferenceId: string,
): Promise<Order> {
  const { error } = await getClient()
    .from("orders")
    .update({ mp_preference_id: preferenceId })
    .eq("id", id);

  ensure(error, "No pudimos guardar la preferencia de pago.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function markOrderPaid(id: string): Promise<Order> {
  const { error } = await getClient().rpc("ditta_mark_order_paid", {
    p_order_id: id,
  });

  ensure(error, "No pudimos confirmar el pago.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function markOrderFailed(id: string): Promise<Order> {
  const { error } = await getClient().rpc("ditta_mark_order_failed", {
    p_order_id: id,
  });

  ensure(error, "No pudimos marcar el pedido como fallido.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

/** Cancelación iniciada por la tienda: libera turnos y no toca stock ni cupón. */
export async function cancelOrder(id: string): Promise<Order> {
  const { error } = await getClient().rpc("ditta_cancel_order", {
    p_order_id: id,
  });

  ensure(error, "No pudimos cancelar el pedido.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function updateOrderShipping(
  id: string,
  shipping: OrderShipping,
): Promise<Order> {
  const { error } = await getClient()
    .from("orders")
    .update({ shipping })
    .eq("id", id);

  ensure(error, "No pudimos guardar el envío.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}
