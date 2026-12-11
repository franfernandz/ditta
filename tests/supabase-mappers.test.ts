import { describe, expect, it } from "vitest";
import {
  mapCoupon,
  mapLoginAttempt,
  mapOrder,
  mapProduct,
  mapReservation,
  mapSession,
  mapStore,
  mapUser,
  mapVisit,
  toCouponInsert,
  toCouponPatch,
  toLoginAttemptInsert,
  toProductInsert,
  toProductPatch,
  toSessionInsert,
  toStoreInsert,
  toStorePatch,
  toUserInsert,
  type CouponRow,
  type LoginAttemptRow,
  type OrderRow,
  type ProductRow,
  type ReservationRow,
  type SessionRow,
  type StoreRow,
  type UserRow,
  type VisitRow,
} from "@/lib/data/supabase-mappers";
import { defaultAvailability } from "@/lib/availability";
import { makeProduct } from "./helpers";

const storeRow: StoreRow = {
  id: "store-1",
  slug: "demo",
  name: "Ditta Demo",
  profile: "Perfil",
  photo_url: null,
  address: "Calle 123",
  category: "Arte y diseño",
  neighborhood: "Palermo",
  province: "CABA",
  latitude: -34.6,
  longitude: -58.4,
  contact: "1155550000",
  whatsapp: "5491155550000",
  email: "demo@ditta.app",
  theme_id: "wine",
  instagram_token: null,
  mp_access_token: null,
  mp_refresh_token: null,
  mp_user_id: null,
  mp_token_expires_at: null,
  mp_scope: null,
  mp_connected_at: null,
  mp_connection_status: null,
  transfer_alias: "ditta.demo",
  transfer_discount_percent: 10,
  status: "active",
  plan: "trial",
  reserve_on_holidays: false,
  owner_email: "demo@ditta.app",
  delivery_notes: "Retiro",
  mi_correo_enabled: true,
  mi_correo_environment: "production",
  mi_correo_customer_id: "customer-1",
  mi_correo_user: "api-user",
  mi_correo_password: "secret",
  mi_correo_origin_postal_code: "1425",
  package_weight_grams: 1500,
  package_height_cm: 30,
  package_width_cm: 25,
  package_length_cm: 40,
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
  availability: { monday: ["morning"] },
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
  subtotal_cents: 1470000,
  discount_cents: 0,
  transfer_discount_cents: 0,
  transfer_discount_percent: 0,
  transfer_alias: null,
  total_cents: 1470000,
  coupon_id: null,
  coupon_code: null,
  payment_method: "mercadopago",
  status: "paid",
  mp_preference_id: "pref-1",
  mp_payment_id: "pay-1",
  delivery_notes: null,
  shipping: null,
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

const couponRow: CouponRow = {
  id: "coupon-1",
  store_id: "store-1",
  code: "BIENVENIDA10",
  discount_type: "percent",
  discount_value: 10,
  scope: "store",
  product_ids: [],
  expires_at: null,
  max_uses: 100,
  used_count: 3,
  active: true,
  created_at: "2026-11-01T12:00:00.000Z",
  updated_at: "2026-11-02T12:00:00.000Z",
};

const reservationRow: ReservationRow = {  id: "res-1",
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
      category: "Arte y diseño",
      neighborhood: "Palermo",
      province: "CABA",
      latitude: -34.6,
      longitude: -58.4,
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: "demo@ditta.app",
      themeId: "wine",
      instagramToken: null,
      mpAccessToken: null,
      mpRefreshToken: null,
      mpUserId: null,
      mpTokenExpiresAt: null,
      mpScope: null,
      mpConnectedAt: null,
      mpConnectionStatus: null,
      transferAlias: "ditta.demo",
      transferDiscountPercent: 10,
      status: "active",
      plan: "trial",
      reserveOnHolidays: false,
      ownerEmail: "demo@ditta.app",
      deliveryNotes: "Retiro",
      miCorreoEnabled: true,
      miCorreoEnvironment: "production",
      miCorreoCustomerId: "customer-1",
      miCorreoUser: "api-user",
      miCorreoPassword: "secret",
      miCorreoOriginPostalCode: "1425",
      packageWeightGrams: 1500,
      packageHeightCm: 30,
      packageWidthCm: 25,
      packageLengthCm: 40,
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
      digitalFileName: null,
      digitalFilePath: null,
      digitalFileSize: null,
      digitalFileType: null,
      type: "service",
      calendarEnabled: true,
      durationMinutes: 90,
      capacityPerSlot: 4,
      availability: { monday: ["morning"] },
      status: "active",
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-02T12:00:00.000Z",
    });
  });

  it("convierte el archivo de un producto digital", () => {
    const product = mapProduct({
      ...productRow,
      type: "digital",
      stock: 0,
      digital_file_name: "guia.pdf",
      digital_file_path: "digital/store-1/archivo.pdf",
      digital_file_size: 2048,
      digital_file_type: "application/pdf",
    });

    expect(product.type).toBe("digital");
    expect(product.digitalFileName).toBe("guia.pdf");
    expect(product.digitalFilePath).toBe("digital/store-1/archivo.pdf");
    expect(product.digitalFileSize).toBe(2048);
    expect(product.digitalFileType).toBe("application/pdf");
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
      digitalFileName: null,
      digitalFilePath: null,
      digitalFileSize: null,
      digitalFileType: null,
    });
    expect(order.status).toBe("paid");
    expect(order.paidAt).toBe("2026-11-18T14:25:00.000Z");
    expect(order.subtotalCents).toBe(1470000);
    expect(order.discountCents).toBe(0);
    expect(order.transferDiscountCents).toBe(0);
    expect(order.transferDiscountPercent).toBe(0);
    expect(order.transferAlias).toBeNull();
    expect(order.paymentMethod).toBe("mercadopago");
    expect(order.couponId).toBeNull();
    expect(order.couponCode).toBeNull();
  });

  it("tolera pedidos sin ítems embebidos", () => {
    expect(mapOrder({ ...orderRow, order_items: null }).items).toEqual([]);
  });

  it("conserva el snapshot del archivo digital en el ítem", () => {
    const order = mapOrder({
      ...orderRow,
      order_items: [
        {
          id: "item-2",
          order_id: "order-1",
          product_id: "prod-2",
          name: "Guía PDF",
          quantity: 1,
          unit_price_cents: 500000,
          reservation_id: null,
          slot_label: null,
          digital_file_name: "guia.pdf",
          digital_file_path: "digital/store-1/guia.pdf",
          digital_file_size: 4096,
          digital_file_type: "application/pdf",
        },
      ],
    });

    expect(order.items[0]).toMatchObject({
      digitalFileName: "guia.pdf",
      digitalFilePath: "digital/store-1/guia.pdf",
      digitalFileSize: 4096,
      digitalFileType: "application/pdf",
    });
  });

  it("mapea los datos de una transferencia bancaria", () => {
    const order = mapOrder({
      ...orderRow,
      payment_method: "transfer",
      transfer_alias: "ditta.demo",
      transfer_discount_percent: 10,
      transfer_discount_cents: 1000,
      total_cents: 9000,
    });

    expect(order.paymentMethod).toBe("transfer");
    expect(order.transferAlias).toBe("ditta.demo");
    expect(order.transferDiscountPercent).toBe(10);
    expect(order.transferDiscountCents).toBe(1000);
    expect(order.totalCents).toBe(9000);
  });

  it("usa el total como subtotal en pedidos anteriores a los cupones", () => {
    const legacy = mapOrder({
      ...orderRow,
      subtotal_cents: null,
      discount_cents: null,
      coupon_id: null,
      coupon_code: null,
    });
    expect(legacy.subtotalCents).toBe(1470000);
    expect(legacy.discountCents).toBe(0);
  });
});

describe("mapCoupon", () => {
  it("convierte todos los campos del cupón", () => {
    expect(mapCoupon(couponRow)).toEqual({
      id: "coupon-1",
      storeId: "store-1",
      code: "BIENVENIDA10",
      discountType: "percent",
      discountValue: 10,
      scope: "store",
      productIds: [],
      expiresAt: null,
      maxUses: 100,
      usedCount: 3,
      active: true,
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-02T12:00:00.000Z",
    });
  });

  it("normaliza product_ids nulo a lista vacía", () => {
    expect(mapCoupon({ ...couponRow, product_ids: null }).productIds).toEqual(
      [],
    );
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
      passwordResetHash: null,
      passwordResetExpiresAt: null,
    });
  });

  it("mapea el token de recuperación del usuario", () => {
    expect(
      mapUser({
        ...userRow,
        password_reset_hash: "hash-del-token",
        password_reset_expires_at: "2026-12-11T12:30:00.000Z",
      }),
    ).toMatchObject({
      passwordResetHash: "hash-del-token",
      passwordResetExpiresAt: "2026-12-11T12:30:00.000Z",
    });
  });
});

describe("mapLoginAttempt y toLoginAttemptInsert", () => {
  const row: LoginAttemptRow = {
    key: "clave",
    failures: 3,
    window_started_at: "2026-12-11T12:00:00.000Z",
    locked_until: null,
    updated_at: "2026-12-11T12:01:00.000Z",
  };

  it("mapea el estado de intentos desde Supabase", () => {
    expect(mapLoginAttempt(row)).toEqual({
      key: "clave",
      failures: 3,
      windowStartedAt: "2026-12-11T12:00:00.000Z",
      lockedUntil: null,
      updatedAt: "2026-12-11T12:01:00.000Z",
    });
  });

  it("convierte el estado al formato de upsert", () => {
    expect(
      toLoginAttemptInsert({
        key: "clave",
        failures: 0,
        windowStartedAt: "2026-12-11T12:00:00.000Z",
        lockedUntil: "2026-12-11T12:02:00.000Z",
        updatedAt: "2026-12-11T12:00:00.000Z",
      }),
    ).toEqual({
      key: "clave",
      failures: 0,
      window_started_at: "2026-12-11T12:00:00.000Z",
      locked_until: "2026-12-11T12:02:00.000Z",
      updated_at: "2026-12-11T12:00:00.000Z",
    });
  });
});

describe("toStoreInsert", () => {
  it("aplica status activo, tema y feriados por defecto", () => {
    const row = toStoreInsert({
      slug: "nueva",
      name: "Nueva",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      category: "Artesanías",
      neighborhood: "Centro",
      province: "CABA",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: "nueva@ditta.app",
      deliveryNotes: null,
    });

    expect(row.status).toBe("active");
    expect(row.theme_id).toBe("original");
    expect(row.reserve_on_holidays).toBe(true);
    expect(row.slug).toBe("nueva");
    expect(row.plan).toBe("trial");
    expect(row.category).toBe("Artesanías");
    expect(row.neighborhood).toBe("Centro");
    expect(row.province).toBe("CABA");
  });

  it("no envía columnas de MiCorreo si el alta no las define", () => {
    const row = toStoreInsert({
      slug: "nueva",
      name: "Nueva",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      category: "Artesanías",
      neighborhood: "Centro",
      province: "CABA",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: "nueva@ditta.app",
      deliveryNotes: null,
    });

    expect("mi_correo_enabled" in row).toBe(false);
    expect("mi_correo_password" in row).toBe(false);
    expect("package_weight_grams" in row).toBe(false);
  });

  it("incluye columnas de MiCorreo cuando se definen", () => {
    const row = toStoreInsert({
      slug: "nueva",
      name: "Nueva",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      category: "Artesanías",
      neighborhood: "Centro",
      province: "CABA",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: "nueva@ditta.app",
      deliveryNotes: null,
      miCorreoEnabled: true,
      miCorreoCustomerId: "customer-1",
      packageWeightGrams: 1500,
    });

    expect(row.mi_correo_enabled).toBe(true);
    expect(row.mi_correo_customer_id).toBe("customer-1");
    expect(row.package_weight_grams).toBe(1500);
  });

  it("respeta status y tema explícitos", () => {
    const row = toStoreInsert({
      slug: "demo",
      name: "Demo",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      category: "Artesanías",
      neighborhood: "Centro",
      province: "CABA",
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

  it("respeta la configuración de feriados", () => {
    const row = toStoreInsert({
      slug: "demo",
      name: "Demo",
      profile: "Perfil",
      photoUrl: null,
      address: "Calle 1",
      category: "Artesanías",
      neighborhood: "Centro",
      province: "CABA",
      contact: "1155550000",
      whatsapp: "5491155550000",
      email: null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: null,
      deliveryNotes: null,
      reserveOnHolidays: false,
    });

    expect(row.reserve_on_holidays).toBe(false);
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

  it("incluye la configuración de feriados", () => {
    expect(toStorePatch({ reserveOnHolidays: false }).reserve_on_holidays).toBe(
      false,
    );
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
      availability: defaultAvailability(),
      status: "active",
    });
    expect("id" in row).toBe(false);
  });

  it("normaliza la disponibilidad al insertar", () => {
    const row = toProductInsert(
      makeProduct({
        availability: { monday: ["morning", "inventada"] } as never,
      }),
    );
    expect(row.availability).toEqual({ monday: ["morning"] });
  });

  it("incluye el archivo digital al insertar un producto digital", () => {
    const row = toProductInsert(
      makeProduct({
        type: "digital",
        stock: 0,
        digitalFileName: "guia.pdf",
        digitalFilePath: "digital/store-1/guia.pdf",
        digitalFileSize: 2048,
        digitalFileType: "application/pdf",
      }),
    );

    expect(row).toMatchObject({
      type: "digital",
      digital_file_name: "guia.pdf",
      digital_file_path: "digital/store-1/guia.pdf",
      digital_file_size: 2048,
      digital_file_type: "application/pdf",
    });
  });

  it("omite las columnas digitales en un producto físico", () => {
    const row = toProductInsert(makeProduct());
    expect("digital_file_path" in row).toBe(false);
  });

  it("solo incluye campos presentes en el patch", () => {
    const row = toProductPatch({ priceCents: 9900, imageUrl: null });
    expect(row.price_cents).toBe(9900);
    expect(row.image_url).toBeNull();
    expect("stock" in row).toBe(false);
    expect(row.updated_at).toBeTruthy();
  });

  it("normaliza la disponibilidad en el patch", () => {
    const row = toProductPatch({
      availability: { tuesday: ["afternoon", "noche"] } as never,
    });
    expect(row.availability).toEqual({ tuesday: ["afternoon"] });
  });

  it("incluye solo los campos digitales presentes en el patch", () => {
    const row = toProductPatch({
      digitalFileName: "guia.pdf",
      digitalFilePath: "digital/store-1/guia.pdf",
      digitalFileSize: 2048,
      digitalFileType: "application/pdf",
    });

    expect(row).toMatchObject({
      digital_file_name: "guia.pdf",
      digital_file_path: "digital/store-1/guia.pdf",
      digital_file_size: 2048,
      digital_file_type: "application/pdf",
    });
  });

  it("limpia el archivo digital con null en el patch", () => {
    const row = toProductPatch({
      digitalFileName: null,
      digitalFilePath: null,
      digitalFileSize: null,
      digitalFileType: null,
    });

    expect(row.digital_file_name).toBeNull();
    expect(row.digital_file_path).toBeNull();
  });
});

describe("toCouponInsert y toCouponPatch", () => {
  it("normaliza el código y los ítems del cupón", () => {
    const row = toCouponInsert({
      storeId: "store-1",
      code: "  bienvenida ",
      discountType: "percent",
      discountValue: 10,
      scope: "items",
      productIds: ["prod-1", "prod-1", "prod-2"],
      maxUses: 50,
    });

    expect(row.code).toBe("BIENVENIDA");
    expect(row.product_ids).toEqual(["prod-1", "prod-2"]);
    expect(row.used_count).toBe(0);
    expect(row.active).toBe(true);
    expect(row.max_uses).toBe(50);
  });

  it("vacía los ítems cuando el alcance es toda la tienda", () => {
    const row = toCouponInsert({
      storeId: "store-1",
      code: "TIENDA",
      discountType: "fixed",
      discountValue: 200000,
      scope: "store",
      productIds: ["prod-1"],
    });
    expect(row.product_ids).toEqual([]);
  });

  it("solo incluye los campos presentes en el patch", () => {
    const row = toCouponPatch({ active: false });
    expect(row.active).toBe(false);
    expect("code" in row).toBe(false);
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

describe("mapSession y toSessionInsert", () => {
  const sessionRow: SessionRow = {
    id: "hash-del-token",
    user_id: "user-1",
    email: "demo@ditta.app",
    role: "store",
    store_id: "store-1",
    created_at: "2026-12-10T12:00:00.000Z",
    expires_at: "2026-12-11T12:00:00.000Z",
  };

  it("mapea la sesión persistida", () => {
    expect(mapSession(sessionRow)).toEqual({
      id: "hash-del-token",
      userId: "user-1",
      email: "demo@ditta.app",
      role: "store",
      storeId: "store-1",
      createdAt: "2026-12-10T12:00:00.000Z",
      expiresAt: "2026-12-11T12:00:00.000Z",
    });
  });

  it("convierte la sesión al formato de inserción", () => {
    const row = toSessionInsert({
      id: "hash-del-token",
      userId: "user-1",
      email: "demo@ditta.app",
      role: "store",
      storeId: "store-1",
      expiresAt: "2026-12-11T12:00:00.000Z",
    });

    expect(row).toEqual({
      id: "hash-del-token",
      user_id: "user-1",
      email: "demo@ditta.app",
      role: "store",
      store_id: "store-1",
      expires_at: "2026-12-11T12:00:00.000Z",
    });
  });
});
