import type { CartItem, Product, Reservation, Store } from "@/lib/types";
import { defaultAvailability } from "@/lib/availability";

export function makeStore(overrides: Partial<Store> = {}): Store {
  return {
    id: "store-1",
    slug: "demo",
    name: "Tienda Demo",
    profile: "Perfil",
    photoUrl: null,
    address: "Calle 123",
    category: "Artesanías",
    neighborhood: "Centro",
    province: "CABA",
    latitude: null,
    longitude: null,
    contact: "1155550000",
    whatsapp: "5491155550000",
    email: "demo@ditta.app",
    themeId: "original",
    instagramToken: null,
    mpAccessToken: null,
    mpRefreshToken: null,
    mpUserId: null,
    mpTokenExpiresAt: null,
    mpScope: null,
    mpConnectedAt: null,
    mpConnectionStatus: null,
    transferAlias: null,
    transferDiscountPercent: 0,
    status: "active",
    plan: "trial",
    reserveOnHolidays: true,
    ownerEmail: "demo@ditta.app",
    deliveryNotes: null,
    miCorreoEnabled: false,
    miCorreoEnvironment: "test",
    miCorreoCustomerId: null,
    miCorreoUser: null,
    miCorreoPassword: null,
    miCorreoOriginPostalCode: null,
    packageWeightGrams: 1000,
    packageHeightCm: 20,
    packageWidthCm: 20,
    packageLengthCm: 20,
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-11-01T12:00:00.000Z",
    ...overrides,
  };
}

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-1",
    storeId: "store-1",
    name: "Producto de prueba",
    description: "Descripción",
    priceCents: 10000,
    stock: 10,
    imageUrl: null,
    type: "product",
    calendarEnabled: false,
    durationMinutes: 60,
    capacityPerSlot: 1,
    availability: defaultAvailability(),
    status: "active",
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-11-01T12:00:00.000Z",
    ...overrides,
  };
}

export function makeReservation(
  overrides: Partial<Reservation> = {},
): Reservation {
  return {
    id: "res-1",
    storeId: "store-1",
    productId: "prod-1",
    slotStart: "2030-01-02T12:00:00.000Z",
    slotEnd: "2030-01-02T13:00:00.000Z",
    capacity: 1,
    status: "confirmed",
    orderId: "order-1",
    createdAt: "2026-11-01T12:00:00.000Z",
    ...overrides,
  };
}

export function makeCartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    productId: "prod-1",
    name: "Producto de prueba",
    priceCents: 10000,
    quantity: 1,
    type: "product",
    calendarEnabled: false,
    reservationId: null,
    slotLabel: null,
    ...overrides,
  };
}
