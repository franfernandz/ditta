import { describe, expect, it } from "vitest";
import {
  computePlatformAnalytics,
  type PlatformAnalyticsInput,
} from "@/lib/platform-analytics";
import { makeOrder, makeProduct, makeStore } from "./helpers";

const NOW = new Date("2026-12-10T12:00:00.000Z");

function store(id: string, overrides: Parameters<typeof makeStore>[0] = {}) {
  return makeStore({
    id,
    slug: id,
    profile: "Cerámica artesanal",
    photoUrl: "https://example.com/foto.jpg",
    address: "Calle 123",
    contact: "1155550000",
    ...overrides,
  });
}

function analyticsInput(
  overrides: Partial<PlatformAnalyticsInput> = {},
): PlatformAnalyticsInput {
  return {
    stores: [],
    products: [],
    orders: [],
    visits: [],
    reservations: [],
    now: NOW,
    ...overrides,
  };
}

describe("computePlatformAnalytics", () => {
  it("devuelve ceros sin datos y sin dividir por cero", () => {
    const result = computePlatformAnalytics(analyticsInput());
    expect(result.stores.total).toBe(0);
    expect(result.traffic.conversionRate).toBe(0);
    expect(result.trialToPremium.rate).toBe(0);
    expect(result.catalog.storeItems).toEqual({});
  });

  it("cuenta tiendas por estado, plan y antigüedad", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        stores: [
          store("a", {
            status: "active",
            plan: "pro",
            createdAt: "2026-12-01T00:00:00.000Z",
          }),
          store("b", {
            status: "active",
            plan: "trial",
            createdAt: "2026-06-01T00:00:00.000Z",
          }),
          store("c", {
            status: "suspended",
            plan: "trial",
            createdAt: "2026-11-20T00:00:00.000Z",
          }),
        ],
      }),
    );

    expect(result.stores).toEqual({
      total: 3,
      active: 2,
      suspended: 1,
      trial: 2,
      pro: 1,
      newLast30Days: 2,
    });
    expect(result.trialToPremium.rate).toBe(33.3);
  });

  it("arma el embudo con perfil, catálogo y primera venta", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        stores: [
          store("a"),
          store("b", { photoUrl: null }),
          store("c", { profile: "" }),
        ],
        products: [
          makeProduct({ id: "p1", storeId: "a", status: "active" }),
          makeProduct({ id: "p2", storeId: "b", status: "active" }),
          makeProduct({ id: "p3", storeId: "c", status: "archived" }),
        ],
        orders: [
          makeOrder({ id: "o1", storeId: "a", status: "paid" }),
          makeOrder({ id: "o2", storeId: "b", status: "pending_payment" }),
        ],
      }),
    );

    expect(result.funnel).toEqual({
      registered: 3,
      profileComplete: 1,
      firstProduct: 2,
      firstPaidOrder: 1,
    });
  });

  it("deduplica visitantes por tienda y calcula la conversión", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        stores: [store("a"), store("b")],
        visits: [
          { storeId: "a", sessionId: "s1" },
          { storeId: "a", sessionId: "s1" },
          { storeId: "a", sessionId: "s2" },
          { storeId: "b", sessionId: "s1" },
        ],
        orders: [
          makeOrder({ id: "o1", storeId: "a", status: "paid" }),
          makeOrder({ id: "o2", storeId: "a", status: "paid" }),
          makeOrder({ id: "o3", storeId: "b", status: "pending_payment" }),
        ],
      }),
    );

    expect(result.traffic.uniqueVisitors).toBe(3);
    expect(result.traffic.conversionRate).toBe(66.7);
  });

  it("suma solo pedidos pagados y separa pendientes", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        orders: [
          makeOrder({ id: "o1", status: "paid", totalCents: 1500 }),
          makeOrder({ id: "o2", status: "paid", totalCents: 2500 }),
          makeOrder({ id: "o3", status: "pending_payment", totalCents: 900 }),
          makeOrder({ id: "o4", status: "cancelled", totalCents: 700 }),
        ],
      }),
    );

    expect(result.commerce.orders).toBe(4);
    expect(result.commerce.paidOrders).toBe(2);
    expect(result.commerce.pendingOrders).toBe(1);
    expect(result.commerce.revenueCents).toBe(4000);
  });

  it("cuenta turnos próximos y descarta vencidos o cancelados", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        reservations: [
          { storeId: "a", status: "confirmed", slotStart: "2026-12-11T12:00:00.000Z" },
          { storeId: "a", status: "selected", slotStart: "2026-12-12T12:00:00.000Z" },
          { storeId: "a", status: "confirmed", slotStart: "2026-12-09T12:00:00.000Z" },
          { storeId: "b", status: "cancelled", slotStart: "2026-12-13T12:00:00.000Z" },
        ],
      }),
    );

    expect(result.commerce.reservations).toBe(4);
    expect(result.commerce.upcomingReservations).toBe(2);
  });

  it("cuenta ítems por tienda sin archivados", () => {
    const result = computePlatformAnalytics(
      analyticsInput({
        products: [
          makeProduct({ id: "p1", storeId: "a", status: "active" }),
          makeProduct({ id: "p2", storeId: "a", status: "draft" }),
          makeProduct({ id: "p3", storeId: "a", status: "archived" }),
          makeProduct({ id: "p4", storeId: "b", status: "active" }),
        ],
      }),
    );

    expect(result.catalog).toMatchObject({
      publishedProducts: 2,
      totalProducts: 4,
      storeItems: { a: 2, b: 1 },
    });
  });
});
