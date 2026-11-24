import { describe, expect, it } from "vitest";
import {
  mapOrder,
  mapProduct,
  mapReservation,
  mapStore,
  mapUser,
  mapVisit,
  toProductInsert,
  toProductPatch,
  toStoreInsert,
  toStorePatch,
  toUserInsert,
  type OrderRow,
  type ProductRow,
  type ReservationRow,
  type StoreRow,
  type UserRow,
  type VisitRow,
} from "@/lib/data/supabase-mappers";
import { makeProduct } from "./helpers";

const storeRow: StoreRow = {
  id: "store-1",
  slug: "demo",
  name: "Ditta Demo",
  profile: "Perfil",
  photo_url: null,
  address: "Calle 123",
  contact: "1155550000",
  whatsapp: "5491155550000",
  email: "demo@ditta.app",
  theme_id: "wine",
  instagram_token: null,
  mp_access_token: null,
  status: "active",
  owner_email: "demo@ditta.app",
  delivery_notes: "Retiro",
  created_at: "2026-11-01T12:00:00.000Z",
  updated_at: "2026-11-02T12:00:00.000Z",
};

const productRow: ProductRow = {
  id: "prod-1",
  store_id: "store-1",
  name: "Taza",
  description: "Cerámica",
  price_cents: 850000,
  stock: 12,
  image_url: null,
  type: "service",
  calendar_enabled: true,
  duration_minutes: 90,
  capacity_per_slot: 4,
  status: "active",
  created_at: "2026-11-01T12:00:00.000Z",
  updated_at: "2026-11-02T12:00:00.000Z",
};

const orderRow: OrderRow = {
  id: "order-1",
  store_id: "store-1",
  customer_name: "Ana",
  customer_email: "ana@example.com",
  customer_phone: "1155550000",
  total_cents: 1470000,
  status: "paid",
  mp_preference_id: "pref-1",
  mp_payment_id: "pay-1",
  delivery_notes: null,
  created_at: "2026-11-18T14:20:00.000Z",
  paid_at: "2026-11-18T14:25:00.000Z",
  order_items: [
    {
      id: "item-1",
      order_id: "order-1",
      product_id: "prod-1",
      name: "Taza",
      quantity: 1,
      unit_price_cents: 850000,
      reservation_id: "res-1",
      slot_label: "10:00",
    },
  ],
};

const reservationRow: ReservationRow = {
  id: "res-1",
  store_id: "store-1",
  product_id: "prod-1",
  slot_start: "2030-01-02T12:00:00.000Z",
  slot_end: "2030-01-02T13:00:00.000Z",
  capacity: 1,
  status: "confirmed",
  order_id: "order-1",
  created_at: "2026-11-01T12:00:00.000Z",
};

const visitRow: VisitRow = {
  id: "visit-1",
  store_id: "store-1",
  session_id: "session-1",
  path: "/demo",
  created_at: "2026-11-02T12:00:00.000Z",
};

const userRow: UserRow = {
  id: "user-1",
  email: "demo@ditta.app",
  name: "Demo",
  password_hash: "abc",
  role: "store",
  store_id: "store-1",
  created_at: "2026-11-01T12:00:00.000Z",
};

describe("mapStore", () => {
  it("convierte snake_case a la entidad Store", () => {
    expect(mapStore(storeRow)).toEqual({
      id: "store-1",
      slug: "demo",
      name: "Ditta Demo",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 123",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: "demo@ditta.app",
      themeId: "wine",
      instagramToken: null,
      mpAccessToken: null,
      status: "active",
      ownerEmail: "demo@ditta.app",
      deliveryNotes: "Retiro",
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-02T12:00:00.000Z",
    });
  });
});

describe("mapProduct", () => {
  it("convierte todos los campos del producto", () => {
    expect(mapProduct(productRow)).toEqual({
      id: "prod-1",
      storeId: "store-1",
      name: "Taza",
      description: "Cerámica",
      priceCents: 850000,
      stock: 12,
      imageUrl: null,
      type: "service",
      calendarEnabled: true,
      durationMinutes: 90,
      capacityPerSlot: 4,
      status: "active",
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-02T12:00:00.000Z",
    });
  });
});

describe("mapOrder", () => {
  it("incluye los ítems del pedido", () => {
    const order = mapOrder(orderRow);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]).toEqual({
      id: "item-1",
      orderId: "order-1",
      productId: "prod-1",
      name: "Taza",
      quantity: 1,
      unitPriceCents: 850000,
      reservationId: "res-1",
      slotLabel: "10:00",
    });
    expect(order.status).toBe("paid");
    expect(order.paidAt).toBe("2026-11-18T14:25:00.000Z");
  });

  it("tolera pedidos sin ítems embebidos", () => {
    expect(mapOrder({ ...orderRow, order_items: null }).items).toEqual([]);
  });
});

describe("otras entidades", () => {
  it("mapea reservas, visitas y usuarios", () => {
    expect(mapReservation(reservationRow)).toMatchObject({
      id: "res-1",
      productId: "prod-1",
      slotStart: "2030-01-02T12:00:00.000Z",
      status: "confirmed",
      orderId: "order-1",
    });
    expect(mapVisit(visitRow)).toMatchObject({
      storeId: "store-1",
      sessionId: "session-1",
      path: "/demo",
    });
    expect(mapUser(userRow)).toMatchObject({
      email: "demo@ditta.app",
      passwordHash: "abc",
      role: "store",
      storeId: "store-1",
    });
  });
});

describe("toStoreInsert", () => {
  it("aplica status y tema por defecto", () => {
    const row = toStoreInsert({
      slug: "nueva",
      name: "Nueva",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: "nueva@ditta.app",
      deliveryNotes: null,
    });

    expect(row.status).toBe("pending");
    expect(row.theme_id).toBe("original");
    expect(row.slug).toBe("nueva");
  });

  it("respeta status y tema explícitos", () => {
    const row = toStoreInsert({
      slug: "demo",
      name: "Demo",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: null,
      deliveryNotes: null,
      status: "active",
      themeId: "wine",
    });

    expect(row.status).toBe("active");
    expect(row.theme_id).toBe("wine");
  });
});

describe("toStorePatch", () => {
  it("solo incluye los campos presentes", () => {
    const row = toStorePatch({ name: "Nuevo nombre" });
    expect(row.name).toBe("Nuevo nombre");
    expect("slug" in row).toBe(false);
    expect("themeId" in row).toBe(false);
    expect(row.updated_at).toBeTruthy();
  });

  it("convierte nulls y campos opcionales", () => {
    const row = toStorePatch({ email: null, mpAccessToken: null, themeId: "play" });
    expect(row.email).toBeNull();
    expect(row.mp_access_token).toBeNull();
    expect(row.theme_id).toBe("play");
  });
});

describe("toProductInsert y toProductPatch", () => {
  it("mapea un producto nuevo", () => {
    const row = toProductInsert(makeProduct({ id: "ignorado" }));
    expect(row).toMatchObject({
      store_id: "store-1",
      name: "Producto de prueba",
      price_cents: 10000,
      stock: 10,
      type: "product",
      calendar_enabled: false,
      duration_minutes: 60,
      capacity_per_slot: 1,
      status: "active",
    });
    expect("id" in row).toBe(false);
  });

  it("solo incluye campos presentes en el patch", () => {
    const row = toProductPatch({ priceCents: 9900, imageUrl: null });
    expect(row.price_cents).toBe(9900);
    expect(row.image_url).toBeNull();
    expect("stock" in row).toBe(false);
    expect(row.updated_at).toBeTruthy();
  });
});

describe("toUserInsert", () => {
  it("normaliza el email", () => {
    const row = toUserInsert({
      email: "  Demo@Ditta.App ",
      name: "Demo",
      passwordHash: "hash",
      role: "store",
      storeId: "store-1",
    });

    expect(row.email).toBe("demo@ditta.app");
    expect(row.password_hash).toBe("hash");
  });
});
