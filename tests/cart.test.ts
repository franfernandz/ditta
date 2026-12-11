import { describe, expect, it } from "vitest";
import {
  addCartItem,
  cartCount,
  cartItemKey,
  cartTotalCents,
  removeCartItem,
  updateCartQuantity,
} from "@/lib/cart";
import { makeCartItem } from "./helpers";

describe("cartItemKey", () => {
  it("usa solo el producto cuando no hay franja horaria", () => {
    expect(cartItemKey("prod-1")).toBe("prod-1");
    expect(cartItemKey("prod-1", null)).toBe("prod-1");
  });

  it("incluye la franja cuando el producto es un servicio reservado", () => {
    expect(cartItemKey("prod-1", "10:00")).toBe("prod-1::10:00");
  });
});

describe("addCartItem", () => {
  it("agrega un producto nuevo al carrito", () => {
    const result = addCartItem([], makeCartItem());
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(1);
  });

  it("suma cantidades del mismo producto sin franja", () => {
    const result = addCartItem(
      [makeCartItem({ quantity: 2 })],
      makeCartItem({ quantity: 3 }),
    );
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(5);
  });

  it("mantiene separadas las reservas de un mismo servicio", () => {
    const result = addCartItem(
      [makeCartItem({ slotLabel: "10:00", type: "service", calendarEnabled: true })],
      makeCartItem({ slotLabel: "11:00", type: "service", calendarEnabled: true }),
    );
    expect(result).toHaveLength(2);
  });

  it("no muta el arreglo original", () => {
    const original = [makeCartItem()];
    addCartItem(original, makeCartItem());
    expect(original).toHaveLength(1);
  });

  it("no duplica un producto digital ya agregado", () => {
    const result = addCartItem(
      [makeCartItem({ type: "digital" })],
      makeCartItem({ type: "digital", quantity: 1 }),
    );
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(1);
  });
});

describe("updateCartQuantity", () => {
  it("actualiza la cantidad del ítem correspondiente", () => {
    const items = [
      makeCartItem({ productId: "a" }),
      makeCartItem({ productId: "b", quantity: 2 }),
    ];
    const result = updateCartQuantity(items, "b", null, 5);
    expect(result.find((item) => item.productId === "b")?.quantity).toBe(5);
  });

  it("elimina el ítem cuando la cantidad es cero o negativa", () => {
    const items = [makeCartItem({ productId: "a" })];
    expect(updateCartQuantity(items, "a", null, 0)).toHaveLength(0);
    expect(updateCartQuantity(items, "a", null, -3)).toHaveLength(0);
  });

  it("mantiene la cantidad digital en 1", () => {
    const items = [makeCartItem({ type: "digital" })];
    const result = updateCartQuantity(items, "prod-1", null, 5);
    expect(result[0].quantity).toBe(1);
  });
});

describe("removeCartItem", () => {
  it("elimina solo la franja indicada", () => {
    const items = [
      makeCartItem({ slotLabel: "10:00" }),
      makeCartItem({ slotLabel: "11:00" }),
    ];
    const result = removeCartItem(items, "prod-1", "10:00");
    expect(result).toHaveLength(1);
    expect(result[0].slotLabel).toBe("11:00");
  });
});

describe("totales", () => {
  it("cuenta la cantidad total de unidades", () => {
    const items = [
      makeCartItem({ quantity: 2 }),
      makeCartItem({ productId: "b", quantity: 3 }),
    ];
    expect(cartCount(items)).toBe(5);
  });

  it("suma el total en centavos", () => {
    const items = [
      makeCartItem({ priceCents: 850000, quantity: 2 }),
      makeCartItem({ productId: "b", priceCents: 620000, quantity: 1 }),
    ];
    expect(cartTotalCents(items)).toBe(2320000);
  });

  it("devuelve 0 con el carrito vacío", () => {
    expect(cartCount([])).toBe(0);
    expect(cartTotalCents([])).toBe(0);
  });
});
