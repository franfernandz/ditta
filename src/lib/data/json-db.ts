import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  Analytics,
  Coupon,
  Database,
  Order,
  OrderItem,
  Product,
  Reservation,
  Store,
  User,
  Visit,
} from "@/lib/types";
import { seedDatabase } from "./seed";
import { normalizeAvailability } from "@/lib/availability";
import { isValidReservationSlot } from "@/lib/slots";
import {
  evaluateCoupon,
  normalizeCouponCode,
  validateCouponDraft,
} from "@/lib/coupons";
import type {
  CheckoutItemInput,
  CouponInput,
  CouponPatch,
  CustomerInput,
  ProductInput,
  StoreInput,
} from "./inputs";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DB_DIR, "db.json");

let cache: Database | null = null;

async function load(): Promise<Database> {
  if (cache) return cache;

  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<Database>;
    cache = {
      stores: (parsed.stores ?? []).map((store) => ({
        ...store,
        reserveOnHolidays: store.reserveOnHolidays ?? true,
      })),
      products: (parsed.products ?? []).map((product) => ({
        ...product,
        availability: normalizeAvailability(product.availability),
      })),
      orders: (parsed.orders ?? []).map((order) => ({
        ...order,
        subtotalCents: order.subtotalCents ?? order.totalCents,
        discountCents: order.discountCents ?? 0,
        couponId: order.couponId ?? null,
        couponCode: order.couponCode ?? null,
      })),
      coupons: parsed.coupons ?? [],
      reservations: parsed.reservations ?? [],
      visits: parsed.visits ?? [],
      users: parsed.users ?? seedDatabase().users,
    };
  } catch {
    cache = seedDatabase();
    await save(cache);
  }

  return cache;
}

async function save(db: Database): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  cache = db;
}

function now(): string {
  return new Date().toISOString();
}

export async function listStores(): Promise<Store[]> {
  const db = await load();
  return [...db.stores].sort((a, b) => a.name.localeCompare(b.name));
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const db = await load();
  return db.stores.find((store) => store.slug === slug) ?? null;
}

export async function getStoreById(id: string): Promise<Store | null> {
  const db = await load();
  return db.stores.find((store) => store.id === id) ?? null;
}

export async function createStore(input: StoreInput): Promise<Store> {
  const db = await load();

  if (db.stores.some((store) => store.slug === input.slug)) {
    throw new Error("El slug ya está en uso. Elegí otro.");
  }

  const timestamp = now();
  const store: Store = {
    ...input,
    id: randomUUID(),
    status: input.status ?? "active",
    reserveOnHolidays: input.reserveOnHolidays ?? true,
    themeId: input.themeId ?? "original",
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  db.stores.push(store);
  await save(db);
  return store;
}

export async function updateStore(
  id: string,
  patch: Partial<Omit<Store, "id" | "createdAt">>,
): Promise<Store> {
  const db = await load();
  const store = db.stores.find((item) => item.id === id);

  if (!store) throw new Error("Tienda no encontrada");

  if (patch.slug && patch.slug !== store.slug) {
    if (db.stores.some((item) => item.slug === patch.slug && item.id !== id)) {
      throw new Error("El slug ya está en uso. Elegí otro.");
    }
  }

  Object.assign(store, patch, { updatedAt: now() });
  await save(db);
  return store;
}

export async function listProducts(
  storeId: string,
  includeDrafts = false,
): Promise<Product[]> {
  const db = await load();
  return db.products
    .filter(
      (product) =>
        product.storeId === storeId &&
        (includeDrafts || product.status === "active"),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getProduct(id: string): Promise<Product | null> {
  const db = await load();
  return db.products.find((product) => product.id === id) ?? null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const db = await load();
  const timestamp = now();
  const product: Product = {
    ...input,
    availability: normalizeAvailability(input.availability),
    id: randomUUID(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  db.products.push(product);
  await save(db);
  return product;
}

export async function updateProduct(
  id: string,
  patch: Partial<Omit<Product, "id" | "createdAt">>,
): Promise<Product> {
  const db = await load();
  const product = db.products.find((item) => item.id === id);

  if (!product) throw new Error("Producto no encontrado");

  Object.assign(product, patch, { updatedAt: now() });
  await save(db);
  return product;
}

export async function archiveProduct(id: string): Promise<Product> {
  return updateProduct(id, { status: "archived" });
}

export async function listCoupons(storeId: string): Promise<Coupon[]> {
  const db = await load();
  return db.coupons
    .filter((coupon) => coupon.storeId === storeId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCoupon(id: string): Promise<Coupon | null> {
  const db = await load();
  return db.coupons.find((coupon) => coupon.id === id) ?? null;
}

export async function getCouponByCode(
  storeId: string,
  code: string,
): Promise<Coupon | null> {
  const db = await load();
  const normalized = normalizeCouponCode(code);
  return (
    db.coupons.find(
      (coupon) =>
        coupon.storeId === storeId && coupon.code === normalized,
    ) ?? null
  );
}

export async function createCoupon(input: CouponInput): Promise<Coupon> {
  const db = await load();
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

  if (db.coupons.some((coupon) => coupon.storeId === input.storeId && coupon.code === code)) {
    throw new Error("Ya existe un cupón con ese código en la tienda.");
  }

  if (input.scope === "items") {
    const invalid = productIds.some(
      (id) => !db.products.some((product) => product.id === id && product.storeId === input.storeId),
    );
    if (invalid) throw new Error("Alguno de los ítems del cupón no pertenece a la tienda.");
  }

  const timestamp = now();
  const coupon: Coupon = {
    id: randomUUID(),
    storeId: input.storeId,
    code,
    discountType: input.discountType,
    discountValue: input.discountValue,
    scope: input.scope,
    productIds: input.scope === "store" ? [] : productIds,
    expiresAt: input.expiresAt ?? null,
    maxUses: input.maxUses ?? null,
    usedCount: 0,
    active: input.active ?? true,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  db.coupons.push(coupon);
  await save(db);
  return coupon;
}

export async function updateCoupon(
  id: string,
  patch: CouponPatch,
): Promise<Coupon> {
  const db = await load();
  const coupon = db.coupons.find((entry) => entry.id === id);

  if (!coupon) throw new Error("Cupón no encontrado");

  if (patch.code && patch.code !== coupon.code) {
    const code = normalizeCouponCode(patch.code);
    const codeError = validateCouponDraft({
      ...coupon,
      code,
      productIds: coupon.productIds,
    });
    if (codeError) throw new Error(codeError);

    if (
      db.coupons.some(
        (entry) =>
          entry.storeId === coupon.storeId &&
          entry.code === code &&
          entry.id !== id,
      )
    ) {
      throw new Error("Ya existe un cupón con ese código en la tienda.");
    }

    coupon.code = code;
  }

  if ("active" in patch && typeof patch.active === "boolean") {
    coupon.active = patch.active;
  }
  if ("expiresAt" in patch) coupon.expiresAt = patch.expiresAt ?? null;
  if ("maxUses" in patch) coupon.maxUses = patch.maxUses ?? null;

  coupon.updatedAt = now();
  await save(db);
  return coupon;
}

export async function setCouponActive(
  id: string,
  active: boolean,
): Promise<Coupon> {
  return updateCoupon(id, { active });
}

export async function listOrders(storeId: string): Promise<Order[]> {
  const db = await load();
  return db.orders
    .filter((order) => order.storeId === storeId)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export async function getOrder(id: string): Promise<Order | null> {
  const db = await load();
  return db.orders.find((order) => order.id === id) ?? null;
}

export async function createOrder(
  storeId: string,
  customer: CustomerInput,
  items: CheckoutItemInput[],
  couponCode?: string | null,
): Promise<Order> {
  const db = await load();

  if (items.length === 0) throw new Error("El carrito está vacío");

  const orderId = randomUUID();
  const orderItems: OrderItem[] = [];
  const reservations: Reservation[] = [];

  for (const item of items) {
    const product = db.products.find(
      (entry) => entry.id === item.productId && entry.storeId === storeId,
    );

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

      const store = db.stores.find((entry) => entry.id === storeId);
      if (
        !isValidReservationSlot(product, item.slotStart, {
          reserveOnHolidays: store?.reserveOnHolidays ?? true,
        })
      ) {
        throw new Error(
          `La franja elegida para ${product.name} no está disponible.`,
        );
      }

      const taken = db.reservations.filter(
        (reservation) =>
          reservation.productId === product.id &&
          reservation.slotStart === item.slotStart &&
          (reservation.status === "selected" ||
            reservation.status === "confirmed"),
      ).length;

      if (taken >= product.capacityPerSlot) {
        throw new Error(`La franja de ${product.name} ya no está disponible`);
      }

      const reservation: Reservation = {
        id: randomUUID(),
        storeId,
        productId: product.id,
        slotStart: item.slotStart,
        slotEnd: item.slotEnd,
        capacity: product.capacityPerSlot,
        status: "selected",
        orderId,
        createdAt: now(),
      };

      reservations.push(reservation);
      reservationId = reservation.id;
      slotLabel = item.slotLabel ?? item.slotStart;
    }

    orderItems.push({
      id: randomUUID(),
      orderId,
      productId: product.id,
      name: product.name,
      quantity,
      unitPriceCents: product.priceCents,
      reservationId,
      slotLabel,
    });
  }

  const subtotalCents = orderItems.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0,
  );

  let coupon: Coupon | null = null;
  let discountCents = 0;

  if (couponCode?.trim()) {
    const code = normalizeCouponCode(couponCode);
    coupon = db.coupons.find(
      (entry) => entry.storeId === storeId && entry.code === code,
    ) ?? null;

    if (!coupon) throw new Error("El cupón no existe.");

    const evaluation = evaluateCoupon(
      coupon,
      orderItems.map((item) => ({
        productId: item.productId,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
      })),
    );

    if (!evaluation.ok) throw new Error(evaluation.message);
    discountCents = evaluation.discountCents;
  }

  const totalCents = Math.max(0, subtotalCents - discountCents);

  const order: Order = {
    id: orderId,
    storeId,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    subtotalCents,
    discountCents,
    totalCents,
    couponId: coupon?.id ?? null,
    couponCode: coupon?.code ?? null,
    status: "pending_payment",
    mpPreferenceId: null,
    mpPaymentId: null,
    deliveryNotes: customer.deliveryNotes ?? null,
    createdAt: now(),
    paidAt: null,
    items: orderItems,
  };

  db.orders.push(order);
  db.reservations.push(...reservations);
  await save(db);

  if (totalCents === 0) {
    return markOrderPaid(orderId);
  }

  return order;
}

export async function setOrderPreference(
  id: string,
  preferenceId: string,
): Promise<Order> {
  const db = await load();
  const order = db.orders.find((item) => item.id === id);

  if (!order) throw new Error("Pedido no encontrado");

  order.mpPreferenceId = preferenceId;
  await save(db);
  return order;
}

export async function markOrderPaid(id: string): Promise<Order> {
  const db = await load();
  const order = db.orders.find((item) => item.id === id);

  if (!order) throw new Error("Pedido no encontrado");
  if (order.status === "paid") return order;

  order.status = "paid";
  order.paidAt = now();

  for (const item of order.items) {
    const product = db.products.find((entry) => entry.id === item.productId);
    if (product) {
      product.stock = Math.max(0, product.stock - item.quantity);
      product.updatedAt = now();
    }
  }

  for (const reservation of db.reservations) {
    if (reservation.orderId === id) reservation.status = "confirmed";
  }

  if (order.couponId) {
    const coupon = db.coupons.find((entry) => entry.id === order.couponId);
    if (coupon) {
      coupon.usedCount += 1;
      coupon.updatedAt = now();
    }
  }

  await save(db);
  return order;
}

export async function markOrderFailed(id: string): Promise<Order> {
  const db = await load();
  const order = db.orders.find((item) => item.id === id);

  if (!order) throw new Error("Pedido no encontrado");
  if (order.status === "paid") return order;

  order.status = "failed";

  for (const reservation of db.reservations) {
    if (reservation.orderId === id) reservation.status = "cancelled";
  }

  await save(db);
  return order;
}

export async function listReservations(
  storeId: string,
  productId?: string,
): Promise<Reservation[]> {
  const db = await load();
  return db.reservations.filter(
    (reservation) =>
      reservation.storeId === storeId &&
      (!productId || reservation.productId === productId),
  );
}

export async function recordVisit(
  storeId: string,
  sessionId: string,
  path: string,
): Promise<Visit> {
  const db = await load();
  const visit: Visit = {
    id: randomUUID(),
    storeId,
    sessionId,
    path,
    createdAt: now(),
  };

  db.visits.push(visit);
  await save(db);
  return visit;
}

export async function getAnalytics(storeId: string): Promise<Analytics> {
  const db = await load();
  const storeVisits = db.visits.filter((visit) => visit.storeId === storeId);
  const sessions = new Set(storeVisits.map((visit) => visit.sessionId));
  const orders = db.orders.filter((order) => order.storeId === storeId);
  const paid = orders.filter((order) => order.status === "paid");

  return {
    visits: sessions.size,
    orders: paid.length,
    revenueCents: paid.reduce((sum, order) => sum + order.totalCents, 0),
    recentOrders: [...orders]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 5),
  };
}

export async function resetDemoData(): Promise<void> {
  cache = seedDatabase();
  await save(cache);
}

export async function listUsers(): Promise<User[]> {
  const db = await load();
  return [...db.users];
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const db = await load();
  const normalized = email.trim().toLowerCase();
  return (
    db.users.find((user) => user.email.toLowerCase() === normalized) ?? null
  );
}

export async function getUserById(id: string): Promise<User | null> {
  const db = await load();
  return db.users.find((user) => user.id === id) ?? null;
}

export async function createUser(
  input: Omit<User, "id" | "createdAt">,
): Promise<User> {
  const db = await load();
  const normalized = input.email.trim().toLowerCase();

  if (db.users.some((user) => user.email.toLowerCase() === normalized)) {
    throw new Error("Ya existe una cuenta con ese email.");
  }

  const user: User = {
    ...input,
    email: normalized,
    id: randomUUID(),
    createdAt: now(),
  };

  db.users.push(user);
  await save(db);
  return user;
}
