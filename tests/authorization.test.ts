import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeOrder, makeProduct, makeStore } from "./helpers";

vi.mock("@/lib/session", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/data/db", () => ({
  getProduct: vi.fn(),
  updateProduct: vi.fn(),
  archiveProduct: vi.fn(),
  createProduct: vi.fn(),
  getCoupon: vi.fn(),
  setCouponActive: vi.fn(),
  updateCoupon: vi.fn(),
  getOrder: vi.fn(),
  markOrderPaid: vi.fn(),
  markOrderFailed: vi.fn(),
  cancelOrder: vi.fn(),
  getStoreById: vi.fn(),
  updateStore: vi.fn(),
}));
vi.mock("@/lib/trial-server", () => ({
  assertCanAddProduct: vi.fn(),
  isTrialLimitError: vi.fn(() => false),
}));
vi.mock("@/lib/micorreo-server", () => ({ afterOrderPaid: vi.fn() }));
vi.mock("@/lib/mercadopago-token", () => ({ getValidMpToken: vi.fn() }));

import * as db from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { getValidMpToken } from "@/lib/mercadopago-token";
import { assertCanAddProduct } from "@/lib/trial-server";
import {
  PATCH as patchProduct,
  DELETE as deleteProduct,
} from "@/app/api/products/[id]/route";
import { POST as createProduct } from "@/app/api/products/route";
import { PATCH as patchCoupon } from "@/app/api/coupons/[id]/route";
import { POST as confirmTransfer } from "@/app/api/orders/[id]/confirm-transfer/route";
import { POST as cancelTransfer } from "@/app/api/orders/[id]/cancel-transfer/route";
import { PATCH as updateStoreRoute } from "@/app/api/store/route";
import { PATCH as platformUpdateStore } from "@/app/api/tienda-admin/stores/[id]/route";
import { POST as mpWebhook } from "@/app/api/webhooks/mercadopago/route";
import type { Session } from "@/lib/session";

const storeSession: Session = {
  role: "store",
  email: "demo@ditta.app",
  storeId: "store-demo",
};
const platformSession: Session = {
  role: "platform",
  email: "admin@ditta.app",
};

const params = (id: string) => ({ params: Promise.resolve({ id }) });

function jsonRequest(url: string, body: unknown, method = "PATCH") {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSession).mockResolvedValue(null);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("productos: propiedad por tienda", () => {
  it("rechaza PATCH sin sesión", async () => {
    const res = await patchProduct(
      jsonRequest("http://localhost/api/products/prod-vela", { name: "x" }),
      params("prod-vela"),
    );
    expect(res.status).toBe(401);
    expect(db.updateProduct).not.toHaveBeenCalled();
  });

  it("rechaza PATCH con rol platform", async () => {
    vi.mocked(getSession).mockResolvedValue(platformSession);
    const res = await patchProduct(
      jsonRequest("http://localhost/api/products/prod-vela", { name: "x" }),
      params("prod-vela"),
    );
    expect(res.status).toBe(401);
  });

  it("devuelve 404 al intentar editar un producto de otra tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getProduct).mockResolvedValue(
      makeProduct({ id: "prod-vela", storeId: "store-luna" }),
    );

    const res = await patchProduct(
      jsonRequest("http://localhost/api/products/prod-vela", {
        name: "HACKEADO",
      }),
      params("prod-vela"),
    );

    expect(res.status).toBe(404);
    expect(db.updateProduct).not.toHaveBeenCalled();
  });

  it("permite editar un producto propio", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    const own = makeProduct({ id: "prod-propio", storeId: "store-demo" });
    vi.mocked(db.getProduct).mockResolvedValue(own);
    vi.mocked(db.updateProduct).mockResolvedValue({ ...own, name: "Nuevo" });

    const res = await patchProduct(
      jsonRequest("http://localhost/api/products/prod-propio", { name: "Nuevo" }),
      params("prod-propio"),
    );

    expect(res.status).toBe(200);
    expect(db.updateProduct).toHaveBeenCalledWith("prod-propio", {
      name: "Nuevo",
    });
  });

  it("no archiva un producto de otra tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getProduct).mockResolvedValue(
      makeProduct({ id: "prod-vela", storeId: "store-luna" }),
    );

    const res = await deleteProduct(
      new Request("http://localhost/api/products/prod-vela", {
        method: "DELETE",
      }),
      params("prod-vela"),
    );

    expect(res.status).toBe(404);
    expect(db.archiveProduct).not.toHaveBeenCalled();
  });

  it("ignora el storeId del body al crear", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(assertCanAddProduct).mockResolvedValue(
      makeStore({ id: "store-demo" }),
    );
    vi.mocked(db.createProduct).mockResolvedValue(
      makeProduct({ id: "prod-nuevo", storeId: "store-demo" }),
    );

    const res = await createProduct(
      jsonRequest(
        "http://localhost/api/products",
        { name: "Intento", storeId: "store-luna" },
        "POST",
      ),
    );

    expect(res.status).toBe(200);
    expect(assertCanAddProduct).toHaveBeenCalledWith("store-demo");
    expect(db.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ storeId: "store-demo" }),
    );
  });
});

describe("cupones: propiedad por tienda", () => {
  it("devuelve 404 al editar un cupón de otra tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getCoupon).mockResolvedValue({
      id: "coupon-luna",
      storeId: "store-luna",
      code: "LUNA10",
      discountType: "percent",
      discountValue: 10,
      scope: "store",
      productIds: [],
      expiresAt: null,
      maxUses: null,
      usedCount: 0,
      active: true,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });

    const res = await patchCoupon(
      jsonRequest("http://localhost/api/coupons/coupon-luna", { active: false }),
      params("coupon-luna"),
    );

    expect(res.status).toBe(404);
    expect(db.setCouponActive).not.toHaveBeenCalled();
  });
});

describe("pedidos: propiedad por tienda", () => {
  it("no confirma un pedido de otra tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getOrder).mockResolvedValue(
      makeOrder({ id: "order-luna", storeId: "store-luna" }),
    );

    const res = await confirmTransfer(
      new Request("http://localhost/api/orders/order-luna/confirm-transfer", {
        method: "POST",
      }),
      params("order-luna"),
    );

    expect(res.status).toBe(404);
    expect(db.markOrderPaid).not.toHaveBeenCalled();
  });

  it("no cancela un pedido de otra tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getOrder).mockResolvedValue(
      makeOrder({ id: "order-luna", storeId: "store-luna" }),
    );

    const res = await cancelTransfer(
      new Request("http://localhost/api/orders/order-luna/cancel-transfer", {
        method: "POST",
      }),
      params("order-luna"),
    );

    expect(res.status).toBe(404);
    expect(db.cancelOrder).not.toHaveBeenCalled();
  });

  it("confirma un pedido propio por transferencia", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    const own = makeOrder({
      id: "order-demo",
      storeId: "store-demo",
      paymentMethod: "transfer",
      status: "pending_payment",
    });
    vi.mocked(db.getOrder).mockResolvedValue(own);
    vi.mocked(db.markOrderPaid).mockResolvedValue({
      ...own,
      status: "paid",
    });

    const res = await confirmTransfer(
      new Request("http://localhost/api/orders/order-demo/confirm-transfer", {
        method: "POST",
      }),
      params("order-demo"),
    );

    expect(res.status).toBe(200);
    expect(db.markOrderPaid).toHaveBeenCalledWith("order-demo");
  });
});

describe("tienda: la sesión manda sobre el body", () => {
  it("ignora id/storeId ajenos y actualiza solo la tienda de la sesión", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    vi.mocked(db.getStoreById).mockResolvedValue(
      makeStore({ id: "store-demo" }),
    );
    vi.mocked(db.updateStore).mockResolvedValue(
      makeStore({ id: "store-demo", name: "Demo nueva" }),
    );

    const res = await updateStoreRoute(
      jsonRequest("http://localhost/api/store", {
        id: "store-luna",
        storeId: "store-luna",
        name: "Demo nueva",
      }),
    );

    expect(res.status).toBe(200);
    expect(db.updateStore).toHaveBeenCalledWith(
      "store-demo",
      expect.objectContaining({ name: "Demo nueva" }),
    );
  });
});

describe("plataforma: rol exigido en el servidor", () => {
  it("rechaza a una tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(storeSession);
    const res = await platformUpdateStore(
      jsonRequest(
        "http://localhost/api/tienda-admin/stores/store-luna",
        { status: "suspended" },
      ),
      params("store-luna"),
    );
    expect(res.status).toBe(401);
    expect(db.updateStore).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión", async () => {
    const res = await platformUpdateStore(
      jsonRequest(
        "http://localhost/api/tienda-admin/stores/store-luna",
        { status: "suspended" },
      ),
      params("store-luna"),
    );
    expect(res.status).toBe(401);
  });

  it("permite a platform suspender una tienda", async () => {
    vi.mocked(getSession).mockResolvedValue(platformSession);
    vi.mocked(db.getStoreById).mockResolvedValue(
      makeStore({ id: "store-luna" }),
    );
    vi.mocked(db.updateStore).mockResolvedValue(
      makeStore({ id: "store-luna", status: "suspended" }),
    );

    const res = await platformUpdateStore(
      jsonRequest(
        "http://localhost/api/tienda-admin/stores/store-luna",
        { status: "suspended" },
      ),
      params("store-luna"),
    );

    expect(res.status).toBe(200);
    expect(db.updateStore).toHaveBeenCalledWith("store-luna", {
      status: "suspended",
    });
  });
});

describe("webhook de Mercado Pago: pedido de la tienda correcta", () => {
  it("ignora un pago cuyo pedido pertenece a otra tienda", async () => {
    vi.mocked(db.getStoreById).mockResolvedValue(
      makeStore({ id: "store-luna" }),
    );
    vi.mocked(getValidMpToken).mockResolvedValue("token");
    vi.mocked(db.getOrder).mockResolvedValue(
      makeOrder({ id: "order-demo", storeId: "store-demo" }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: "approved",
            external_reference: "order-demo",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const res = await mpWebhook(
      new Request(
        "http://localhost/api/webhooks/mercadopago?store=store-luna&type=payment",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "payment", data: { id: "123" } }),
        },
      ),
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ ok: true, ignored: true });
    expect(db.markOrderPaid).not.toHaveBeenCalled();
  });

  it("marca pagado cuando el pedido sí es de la tienda", async () => {
    vi.mocked(db.getStoreById).mockResolvedValue(
      makeStore({ id: "store-luna" }),
    );
    vi.mocked(getValidMpToken).mockResolvedValue("token");
    vi.mocked(db.getOrder).mockResolvedValue(
      makeOrder({ id: "order-luna", storeId: "store-luna" }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            status: "approved",
            external_reference: "order-luna",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const res = await mpWebhook(
      new Request(
        "http://localhost/api/webhooks/mercadopago?store=store-luna&type=payment",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "payment", data: { id: "123" } }),
        },
      ),
    );

    expect(res.status).toBe(200);
    expect(db.markOrderPaid).toHaveBeenCalledWith("order-luna");
  });
});
