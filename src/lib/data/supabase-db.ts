import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Analytics,
  Coupon,
  Order,
  Product,
  Reservation,
  Store,
  User,
  Visit,
} from "@/lib/types";
import type {
  CheckoutItemInput,
  CouponInput,
  CouponPatch,
  CustomerInput,
  ProductInput,
  StoreInput,
} from "./inputs";
import { isValidReservationSlot } from "@/lib/slots";
import {
  evaluateCoupon,
  normalizeCouponCode,
  validateCouponCode,
  validateCouponDraft,
} from "@/lib/coupons";
import {
  mapCoupon,
  mapOrder,
  mapProduct,
  mapReservation,
  mapStore,
  mapUser,
  mapVisit,
  toCouponInsert,
  toCouponPatch,
  toProductInsert,
  toProductPatch,
  toStoreInsert,
  toStorePatch,
  toUserInsert,
  type CouponRow,
  type OrderItemRow,
  type OrderRow,
  type ProductRow,
  type ReservationRow,
  type StoreRow,
  type UserRow,
  type VisitRow,
} from "./supabase-mappers";

const SUPABASE_URL = "NEXT_PUBLIC_SUPABASE_URL";
const SERVICE_KEY = "SUPABASE_SERVICE_ROLE_KEY";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function isSupabaseConfigured(): boolean {
  const backend = process.env.DITTA_DATA_BACKEND?.trim().toLowerCase();

  if (backend === "json") return false;

  const url = process.env[SUPABASE_URL]?.trim();
  const key = process.env[SERVICE_KEY]?.trim();

  if (backend === "supabase") return true;
  return Boolean(url && key);
}

let cached: SupabaseClient | null = null;

function client(): SupabaseClient {
  if (cached) return cached;

  const url = process.env[SUPABASE_URL]?.trim();
  const key = process.env[SERVICE_KEY]?.trim();

  if (!url || !key) {
    throw new Error(
      "Supabase no está configurado. Definí NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY, o usá DITTA_DATA_BACKEND=json.",
    );
  }

  cached = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cached;
}

interface SupabaseError {
  message: string;
  code?: string;
}

function ensure(error: SupabaseError | null, fallback: string): void {
  if (error) throw new Error(error.message || fallback);
}

function ensureUnique(
  error: SupabaseError | null,
  message: string,
  fallback: string,
): void {
  if (error?.code === "23505") throw new Error(message);
  ensure(error, fallback);
}

export async function listStores(): Promise<Store[]> {
  const { data, error } = await client()
    .from("stores")
    .select("*")
    .order("name");

  ensure(error, "No pudimos leer las tiendas.");
  return ((data ?? []) as StoreRow[]).map(mapStore);
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const { data, error } = await client()
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  ensure(error, "No pudimos leer la tienda.");
  return data ? mapStore(data as StoreRow) : null;
}

export async function getStoreById(id: string): Promise<Store | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await client()
    .from("stores")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer la tienda.");
  return data ? mapStore(data as StoreRow) : null;
}

export async function createStore(input: StoreInput): Promise<Store> {
  const { data, error } = await client()
    .from("stores")
    .insert(toStoreInsert(input))
    .select("*")
    .single();

  ensureUnique(
    error,
    "El slug ya está en uso. Elegí otro.",
    "No pudimos crear la tienda.",
  );

  return mapStore(data as StoreRow);
}

export async function updateStore(
  id: string,
  patch: Partial<Omit<Store, "id" | "createdAt">>,
): Promise<Store> {
  const { data, error } = await client()
    .from("stores")
    .update(toStorePatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensureUnique(
    error,
    "El slug ya está en uso. Elegí otro.",
    "No pudimos actualizar la tienda.",
  );

  if (!data) throw new Error("Tienda no encontrada");
  return mapStore(data as StoreRow);
}

export async function listProducts(
  storeId: string,
  includeDrafts = false,
): Promise<Product[]> {
  let query = client()
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .order("name");

  if (!includeDrafts) query = query.eq("status", "active");

  const { data, error } = await query;
  ensure(error, "No pudimos leer el catálogo.");
  return ((data ?? []) as ProductRow[]).map(mapProduct);
}

export async function getProduct(id: string): Promise<Product | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await client()
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el producto.");
  return data ? mapProduct(data as ProductRow) : null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await client()
    .from("products")
    .insert(toProductInsert(input))
    .select("*")
    .single();

  ensure(error, "No pudimos crear el producto.");
  return mapProduct(data as ProductRow);
}

export async function updateProduct(
  id: string,
  patch: Partial<Omit<Product, "id" | "createdAt">>,
): Promise<Product> {
  if (!isUuid(id)) throw new Error("Producto no encontrado");

  const { data, error } = await client()
    .from("products")
    .update(toProductPatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensure(error, "No pudimos actualizar el producto.");
  if (!data) throw new Error("Producto no encontrado");
  return mapProduct(data as ProductRow);
}

export async function archiveProduct(id: string): Promise<Product> {
  return updateProduct(id, { status: "archived" });
}

export async function listCoupons(storeId: string): Promise<Coupon[]> {
  const { data, error } = await client()
    .from("coupons")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  ensure(error, "No pudimos leer los cupones.");
  return ((data ?? []) as CouponRow[]).map(mapCoupon);
}

export async function getCoupon(id: string): Promise<Coupon | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await client()
    .from("coupons")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el cupón.");
  return data ? mapCoupon(data as CouponRow) : null;
}

export async function getCouponByCode(
  storeId: string,
  code: string,
): Promise<Coupon | null> {
  const { data, error } = await client()
    .from("coupons")
    .select("*")
    .eq("store_id", storeId)
    .eq("code", normalizeCouponCode(code))
    .maybeSingle();

  ensure(error, "No pudimos leer el cupón.");
  return data ? mapCoupon(data as CouponRow) : null;
}

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const code = normalizeCouponCode(input.code);
  const productIds = [...new Set(input.productIds ?? [])];

  const validationError = validateCouponDraft({
    code,
    discountType: input.discountType,
    discountValue: input.discountValue,
    scope: input.scope,
    productIds,
    expiresAt: input.expiresAt ?? null,
    maxUses: input.maxUses ?? null,
  });

  if (validationError) throw new Error(validationError);

  const { data, error } = await client()
    .from("coupons")
    .insert(toCouponInsert({ ...input, code }))
    .select("*")
    .single();

  ensureUnique(
    error,
    "Ya existe un cupón con ese código en la tienda.",
    "No pudimos crear el cupón.",
  );

  return mapCoupon(data as CouponRow);
}

export async function updateCoupon(
  id: string,
  patch: CouponPatch,
): Promise<Coupon> {
  if (patch.code) {
    const codeError = validateCouponCode(normalizeCouponCode(patch.code));
    if (codeError) throw new Error(codeError);
  }

  const { data, error } = await client()
    .from("coupons")
    .update(toCouponPatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensureUnique(
    error,
    "Ya existe un cupón con ese código en la tienda.",
    "No pudimos actualizar el cupón.",
  );

  if (!data) throw new Error("Cupón no encontrado");
  return mapCoupon(data as CouponRow);
}

export async function setCouponActive(
  id: string,
  active: boolean,
): Promise<Coupon> {
  return updateCoupon(id, { active });
}

export async function listOrders(storeId: string): Promise<Order[]> {
  const { data, error } = await client()
    .from("orders")
    .select("*, order_items(*)")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  ensure(error, "No pudimos leer los pedidos.");
  return ((data ?? []) as OrderRow[]).map(mapOrder);
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await client()
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el pedido.");
  return data ? mapOrder(data as OrderRow) : null;
}

export async function createOrder(
  storeId: string,
  customer: CustomerInput,
  items: CheckoutItemInput[],
  couponCode?: string | null,
): Promise<Order> {
  if (items.length === 0) throw new Error("El carrito está vacío");

  const db = client();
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
    .select("reserve_on_holidays")
    .eq("id", storeId)
    .maybeSingle();

  ensure(storeError, "No pudimos leer la tienda.");
  const reserveOnHolidays =
    (storeRow as { reserve_on_holidays: boolean | null } | null)
      ?.reserve_on_holidays ?? true;

  const orderItems: OrderItemRow[] = [];
  const reservations: ReservationRow[] = [];

  for (const item of items) {
    const product = products.get(item.productId);

    if (!product) throw new Error("Producto no encontrado");
    if (product.status !== "active") {
      throw new Error(`${product.name} no está disponible`);
    }

    const quantity = Math.max(1, Math.floor(item.quantity));
    if (product.stock < quantity) {
      throw new Error(`Stock insuficiente para ${product.name}`);
    }

    let reservationId: string | null = null;
    let slotLabel: string | null = null;

    if (product.type === "service" && product.calendarEnabled) {
      if (!item.slotStart || !item.slotEnd) {
        throw new Error(`Elegí fecha y hora para ${product.name}`);
      }

      if (
        !isValidReservationSlot(product, item.slotStart, {
          reserveOnHolidays,
        })
      ) {
        throw new Error(
          `La franja elegida para ${product.name} no está disponible.`,
        );
      }

      const { count, error: countError } = await db
        .from("reservations")
        .select("id", { count: "exact", head: true })
        .eq("product_id", product.id)
        .eq("slot_start", item.slotStart)
        .in("status", ["selected", "confirmed"]);

      ensure(countError, "No pudimos verificar la disponibilidad.");

      if ((count ?? 0) >= product.capacityPerSlot) {
        throw new Error(`La franja de ${product.name} ya no está disponible`);
      }

      reservationId = randomUUID();
      slotLabel = item.slotLabel ?? item.slotStart;

      reservations.push({
        id: reservationId,
        store_id: storeId,
        product_id: product.id,
        slot_start: item.slotStart,
        slot_end: item.slotEnd,
        capacity: product.capacityPerSlot,
        status: "selected",
        order_id: null,
        created_at: new Date().toISOString(),
      });
    }

    orderItems.push({
      id: randomUUID(),
      order_id: "",
      product_id: product.id,
      name: product.name,
      quantity,
      unit_price_cents: product.priceCents,
      reservation_id: reservationId,
      slot_label: slotLabel,
    });
  }

  const subtotalCents = orderItems.reduce(
    (sum, item) => sum + item.unit_price_cents * item.quantity,
    0,
  );

  let coupon: Coupon | null = null;
  let discountCents = 0;

  if (couponCode?.trim()) {
    coupon = await getCouponByCode(storeId, couponCode);
    if (!coupon) throw new Error("El cupón no existe.");

    const evaluation = evaluateCoupon(
      coupon,
      orderItems.map((item) => ({
        productId: item.product_id,
        unitPriceCents: item.unit_price_cents,
        quantity: item.quantity,
      })),
    );

    if (!evaluation.ok) throw new Error(evaluation.message);
    discountCents = evaluation.discountCents;
  }

  const totalCents = Math.max(0, subtotalCents - discountCents);

  const { data: orderRow, error: orderError } = await db
    .from("orders")
    .insert({
      store_id: storeId,
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
      subtotal_cents: subtotalCents,
      discount_cents: discountCents,
      total_cents: totalCents,
      coupon_id: coupon?.id ?? null,
      coupon_code: coupon?.code ?? null,
      status: "pending_payment",
      mp_preference_id: null,
      mp_payment_id: null,
      delivery_notes: customer.deliveryNotes ?? null,
      paid_at: null,
    })
    .select("*")
    .single();

  ensure(orderError, "No pudimos crear el pedido.");

  const orderId = (orderRow as OrderRow).id;

  const cleanup = async () => {
    await db.from("orders").delete().eq("id", orderId);
  };

  if (reservations.length > 0) {
    const { error: reservationsError } = await db
      .from("reservations")
      .insert(reservations.map((row) => ({ ...row, order_id: orderId })));

    if (reservationsError) {
      await cleanup();
      throw new Error(reservationsError.message);
    }
  }

  const itemRows = orderItems.map((row) => ({ ...row, order_id: orderId }));
  const { error: itemsError } = await db.from("order_items").insert(itemRows);

  if (itemsError) {
    await cleanup();
    throw new Error(itemsError.message);
  }

  if (totalCents === 0) {
    return markOrderPaid(orderId);
  }

  return mapOrder({ ...(orderRow as OrderRow), order_items: itemRows });
}

export async function setOrderPreference(
  id: string,
  preferenceId: string,
): Promise<Order> {
  const { error } = await client()
    .from("orders")
    .update({ mp_preference_id: preferenceId })
    .eq("id", id);

  ensure(error, "No pudimos guardar la preferencia de pago.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function markOrderPaid(id: string): Promise<Order> {
  const { error } = await client().rpc("ditta_mark_order_paid", {
    p_order_id: id,
  });

  ensure(error, "No pudimos confirmar el pago.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function markOrderFailed(id: string): Promise<Order> {
  const { error } = await client().rpc("ditta_mark_order_failed", {
    p_order_id: id,
  });

  ensure(error, "No pudimos marcar el pedido como fallido.");

  const order = await getOrder(id);
  if (!order) throw new Error("Pedido no encontrado");
  return order;
}

export async function listReservations(
  storeId: string,
  productId?: string,
): Promise<Reservation[]> {
  let query = client()
    .from("reservations")
    .select("*")
    .eq("store_id", storeId)
    .order("slot_start");

  if (productId) query = query.eq("product_id", productId);

  const { data, error } = await query;
  ensure(error, "No pudimos leer los turnos.");
  return ((data ?? []) as ReservationRow[]).map(mapReservation);
}

export async function recordVisit(
  storeId: string,
  sessionId: string,
  path: string,
): Promise<Visit> {
  const { data, error } = await client()
    .from("visits")
    .insert({ store_id: storeId, session_id: sessionId, path })
    .select("*")
    .single();

  ensure(error, "No pudimos registrar la visita.");
  return mapVisit(data as VisitRow);
}

export async function getAnalytics(storeId: string): Promise<Analytics> {
  const [visitsResult, ordersResult] = await Promise.all([
    client().from("visits").select("session_id").eq("store_id", storeId),
    client()
      .from("orders")
      .select("*, order_items(*)")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false }),
  ]);

  ensure(visitsResult.error, "No pudimos leer las visitas.");
  ensure(ordersResult.error, "No pudimos leer los pedidos.");

  const sessions = new Set(
    ((visitsResult.data ?? []) as Array<{ session_id: string }>).map(
      (visit) => visit.session_id,
    ),
  );
  const orders = ((ordersResult.data ?? []) as OrderRow[]).map(mapOrder);
  const paid = orders.filter((order) => order.status === "paid");

  return {
    visits: sessions.size,
    orders: paid.length,
    revenueCents: paid.reduce((sum, order) => sum + order.totalCents, 0),
    recentOrders: orders.slice(0, 5),
  };
}

export async function resetDemoData(): Promise<void> {
  throw new Error(
    "El reset de datos demo solo está disponible con persistencia local.",
  );
}

export async function listUsers(): Promise<User[]> {
  const { data, error } = await client()
    .from("users")
    .select("*")
    .order("created_at");

  ensure(error, "No pudimos leer los usuarios.");
  return ((data ?? []) as UserRow[]).map(mapUser);
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  const { data, error } = await client()
    .from("users")
    .select("*")
    .eq("email", normalized)
    .maybeSingle();

  ensure(error, "No pudimos leer el usuario.");
  return data ? mapUser(data as UserRow) : null;
}

export async function getUserById(id: string): Promise<User | null> {
  const { data, error } = await client()
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el usuario.");
  return data ? mapUser(data as UserRow) : null;
}

export async function createUser(
  input: Omit<User, "id" | "createdAt">,
): Promise<User> {
  const { data, error } = await client()
    .from("users")
    .insert(toUserInsert(input))
    .select("*")
    .single();

  ensureUnique(
    error,
    "Ya existe una cuenta con ese email.",
    "No pudimos crear la cuenta.",
  );

  return mapUser(data as UserRow);
}

export type { CheckoutItemInput, CustomerInput, ProductInput, StoreInput };
