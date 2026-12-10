import { afterEach, describe, expect, it, vi } from "vitest";
import { createMercadoPagoPreference } from "@/lib/mercadopago";
import type { Order, Store } from "@/lib/types";

function makeStore(overrides: Partial<Store> = {}): Store {
  return {
    id: "store-1",
    slug: "demo",
    name: "Tienda Demo",
    profile: "Perfil",
    photoUrl: null,
    address: "Dirección",
    category: "Artesanías",
    neighborhood: "Centro",
    province: "CABA",
    latitude: null,
    longitude: null,
    contact: "Contacto",
    whatsapp: "1155550000",
    email: "demo@ditta.app",
    themeId: "original",
    instagramToken: null,
    mpAccessToken: "APP_USR-test-token",
    mpRefreshToken: null,
    mpUserId: null,
    mpTokenExpiresAt: null,
    mpScope: null,
    mpConnectedAt: null,
    mpConnectionStatus: "connected",
    transferAlias: null,
    transferDiscountPercent: 0,
    status: "active",
    plan: "pro",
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

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "order-1",
    storeId: "store-1",
    customerName: "Cliente Demo",
    customerEmail: "cliente@example.com",
    customerPhone: "1155550000",
    subtotalCents: 10000,
    discountCents: 0,
    transferDiscountCents: 0,
    transferDiscountPercent: 0,
    transferAlias: null,
    totalCents: 10000,
    couponId: null,
    couponCode: null,
    paymentMethod: "mercadopago",
    status: "pending_payment",
    mpPreferenceId: null,
    mpPaymentId: null,
    deliveryNotes: null,
    shipping: null,
    createdAt: "2026-12-02T12:00:00.000Z",
    paidAt: null,
    items: [
      {
        id: "item-1",
        orderId: "order-1",
        productId: "prod-1",
        name: "Producto de prueba",
        quantity: 1,
        unitPriceCents: 10000,
        reservationId: null,
        slotLabel: null,
      },
    ],
    ...overrides,
  };
}

function mockResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  } as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("createMercadoPagoPreference", () => {
  it("usa init_point en producción", async () => {
    vi.stubEnv("MERCADO_PAGO_SANDBOX", "false");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse({
          id: "pref-1",
          init_point:
            "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1",
          sandbox_init_point:
            "https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1",
        }),
      ),
    );

    const result = await createMercadoPagoPreference(
      makeStore(),
      makeOrder(),
      "https://ditta.test",
    );

    expect(result?.preferenceId).toBe("pref-1");
    expect(result?.initPoint).toContain("www.mercadopago.com.ar");
  });

  it("usa sandbox_init_point en sandbox", async () => {
    vi.stubEnv("MERCADO_PAGO_SANDBOX", "true");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse({
          id: "pref-1",
          init_point:
            "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1",
          sandbox_init_point:
            "https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1",
        }),
      ),
    );

    const result = await createMercadoPagoPreference(
      makeStore(),
      makeOrder(),
      "https://ditta.test",
    );

    expect(result?.initPoint).toContain("sandbox.mercadopago.com.ar");
  });

  it("envía external_reference, back_urls y notification_url", async () => {
    vi.stubEnv("MERCADO_PAGO_SANDBOX", "false");
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse({
        id: "pref-1",
        init_point:
          "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=pref-1",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createMercadoPagoPreference(
      makeStore(),
      makeOrder(),
      "https://ditta.test/",
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      external_reference: string;
      notification_url: string;
      back_urls: { success: string; failure: string; pending: string };
      items: Array<{ unit_price: number }>;
    };

    expect(url).toBe("https://api.mercadopago.com/checkout/preferences");
    expect(body.external_reference).toBe("order-1");
    expect(body.notification_url).toBe(
      "https://ditta.test/api/webhooks/mercadopago?store=store-1",
    );
    expect(body.back_urls.success).toBe(
      "https://ditta.test/demo/order/order-1?status=success",
    );
    expect(body.back_urls.failure).toBe(
      "https://ditta.test/demo/order/order-1?status=failure",
    );
    expect(body.items[0].unit_price).toBe(100);
  });
});
