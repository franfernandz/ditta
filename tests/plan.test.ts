import { describe, expect, it } from "vitest";
import type { Order } from "@/lib/types";
import {
  canAddProduct,
  canSell,
  countTrialProducts,
  countTrialSales,
  DITTA_PRO_MONTHLY_ARS,
  DITTA_PRO_YEARLY_ARS,
  remainingProducts,
  remainingSales,
  TRIAL_PRODUCT_LIMIT,
  TRIAL_SALES_LIMIT,
} from "@/lib/plan";
import { makeProduct, makeStore } from "./helpers";

function ordersWith(statuses: Order["status"][]): Order[] {
  return statuses.map(
    (status) => ({ id: `order-${status}`, status }) as Order,
  );
}

describe("límites del período de prueba", () => {
  it("define los precios de Ditta Pro", () => {
    expect(DITTA_PRO_MONTHLY_ARS).toBe(10_000);
    expect(DITTA_PRO_YEARLY_ARS).toBe(100_000);
  });

  it("cuenta productos no archivados", () => {
    const products = [
      makeProduct({ id: "p1", status: "active" }),
      makeProduct({ id: "p2", status: "draft" }),
      makeProduct({ id: "p3", status: "archived" }),
    ];

    expect(countTrialProducts(products)).toBe(2);
  });

  it("bloquea el cuarto producto durante el trial", () => {
    const store = makeStore({ plan: "trial" });
    const products = [
      makeProduct({ id: "p1" }),
      makeProduct({ id: "p2" }),
      makeProduct({ id: "p3" }),
    ];

    expect(TRIAL_PRODUCT_LIMIT).toBe(3);
    expect(canAddProduct(store, products)).toBe(false);
    expect(canAddProduct(store, products.slice(0, 2))).toBe(true);
    expect(remainingProducts(store, products)).toBe(0);
  });

  it("permite productos ilimitados en Ditta Pro", () => {
    const store = makeStore({ plan: "pro" });
    const products = Array.from({ length: 10 }, (_, index) =>
      makeProduct({ id: `p${index}` }),
    );

    expect(canAddProduct(store, products)).toBe(true);
    expect(remainingProducts(store, products)).toBe(Number.POSITIVE_INFINITY);
  });

  it("cuenta ventas pagadas y pedidos pendientes", () => {
    expect(
      countTrialSales(
        ordersWith(["paid", "paid", "pending_payment", "failed"]),
      ),
    ).toBe(3);
  });

  it("bloquea la sexta venta durante el trial", () => {
    const store = makeStore({ plan: "trial" });
    const orders = ordersWith([
      "paid",
      "paid",
      "paid",
      "paid",
      "pending_payment",
    ]);

    expect(TRIAL_SALES_LIMIT).toBe(5);
    expect(canSell(store, orders)).toBe(false);
    expect(canSell(store, orders.slice(0, 4))).toBe(true);
    expect(remainingSales(store, orders)).toBe(0);
  });

  it("permite ventas ilimitadas en Ditta Pro", () => {
    const store = makeStore({ plan: "pro" });
    const orders = Array.from({ length: 12 }, (_, index) =>
      ({ id: `o${index}`, status: "paid" }) as Order,
    );

    expect(canSell(store, orders)).toBe(true);
    expect(remainingSales(store, orders)).toBe(Number.POSITIVE_INFINITY);
  });
});
