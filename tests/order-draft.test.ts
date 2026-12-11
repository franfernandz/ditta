import { describe, expect, it } from "vitest";
import { buildOrderDraft, reservationSlotKey } from "@/lib/order-draft";
import type { Coupon } from "@/lib/types";
import { makeProduct } from "./helpers";

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "coupon-1",
    storeId: "store-1",
    code: "BIENVENIDA10",
    discountType: "percent",
    discountValue: 10,
    scope: "store",
    productIds: [],
    expiresAt: null,
    maxUses: null,
    usedCount: 0,
    active: true,
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-11-01T12:00:00.000Z",
    ...overrides,
  };
}

const SLOT_START = "2030-01-02T12:00:00.000Z";
const SLOT_END = "2030-01-02T13:00:00.000Z";

describe("buildOrderDraft", () => {
  it("arma los ítems y calcula subtotal y total sin tocar la base", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000, stock: 5 })],
      ["prod-2", makeProduct({ id: "prod-2", priceCents: 2500, stock: 5 })],
    ]);

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products,
      items: [
        { productId: "prod-1", quantity: 2 },
        { productId: "prod-2", quantity: 1 },
      ],
      takenBySlot: new Map(),
      now: "2026-12-02T12:00:00.000Z",
    });

    expect(draft.items).toHaveLength(2);
    expect(draft.subtotalCents).toBe(22500);
    expect(draft.discountCents).toBe(0);
    expect(draft.totalCents).toBe(22500);
    expect(draft.reservations).toHaveLength(0);
    expect(draft.createdAt).toBe("2026-12-02T12:00:00.000Z");
    expect(draft.items.every((item) => item.orderId === draft.orderId)).toBe(
      true,
    );
  });

  it("aplica el cupón sobre el subtotal elegible", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000 })],
    ]);

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products,
      items: [{ productId: "prod-1", quantity: 1 }],
      coupon: makeCoupon(),
      couponCode: "BIENVENIDA10",
      takenBySlot: new Map(),
    });

    expect(draft.subtotalCents).toBe(10000);
    expect(draft.discountCents).toBe(1000);
    expect(draft.totalCents).toBe(9000);
    expect(draft.coupon?.code).toBe("BIENVENIDA10");
  });

  it("aplica el descuento por transferencia después del cupón", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000 })],
    ]);

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products,
      items: [{ productId: "prod-1", quantity: 1 }],
      coupon: makeCoupon(),
      couponCode: "BIENVENIDA10",
      paymentMethod: "transfer",
      transferAlias: "ditta.demo",
      transferDiscountPercent: 5,
      takenBySlot: new Map(),
    });

    expect(draft.subtotalCents).toBe(10000);
    expect(draft.discountCents).toBe(1000);
    expect(draft.transferDiscountCents).toBe(450);
    expect(draft.transferDiscountPercent).toBe(5);
    expect(draft.transferAlias).toBe("ditta.demo");
    expect(draft.totalCents).toBe(8550);
    expect(draft.paymentMethod).toBe("transfer");
  });

  it("suma el costo de envío después de los descuentos", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000 })],
    ]);

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products,
      items: [{ productId: "prod-1", quantity: 1 }],
      coupon: makeCoupon(),
      couponCode: "BIENVENIDA10",
      paymentMethod: "transfer",
      transferAlias: "ditta.demo",
      transferDiscountPercent: 5,
      shipping: {
        deliveredType: "D",
        productType: "CP",
        productName: "Correo Argentino Clásico",
        costCents: 120000,
        address: {
          streetName: "Av. Corrientes",
          streetNumber: "1234",
          floor: null,
          apartment: null,
          city: "CABA",
          province: "CABA",
          provinceCode: "C",
          postalCode: "C1425ABC",
        },
      },
      takenBySlot: new Map(),
    });

    expect(draft.totalCents).toBe(8550 + 120000);
    expect(draft.shipping).toMatchObject({
      deliveredType: "D",
      productType: "CP",
      costCents: 120000,
    });
  });

  it("rechaza transferencia si la tienda no tiene alias", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000 })],
    ]);

    expect(() =>
      buildOrderDraft({
        storeId: "store-1",
        reserveOnHolidays: true,
        products,
        items: [{ productId: "prod-1", quantity: 1 }],
        paymentMethod: "transfer",
        transferAlias: null,
        takenBySlot: new Map(),
      }),
    ).toThrow("transferencia bancaria");
  });

  it("rechaza productos inactivos o sin stock", () => {
    const inactive = new Map([
      ["prod-1", makeProduct({ id: "prod-1", status: "archived" })],
    ]);
    const noStock = new Map([
      ["prod-1", makeProduct({ id: "prod-1", stock: 0 })],
    ]);

    const base = {
      storeId: "store-1",
      reserveOnHolidays: true,
      items: [{ productId: "prod-1", quantity: 1 }],
      takenBySlot: new Map<string, number>(),
    };

    expect(() => buildOrderDraft({ ...base, products: inactive })).toThrow(
      "no está disponible",
    );
    expect(() => buildOrderDraft({ ...base, products: noStock })).toThrow(
      "Stock insuficiente",
    );
  });

  it("rechaza un cupón inexistente cuando se envió un código", () => {
    const products = new Map([
      ["prod-1", makeProduct({ id: "prod-1", priceCents: 10000 })],
    ]);

    expect(() =>
      buildOrderDraft({
        storeId: "store-1",
        reserveOnHolidays: true,
        products,
        items: [{ productId: "prod-1", quantity: 1 }],
        coupon: null,
        couponCode: "NOEXISTE",
        takenBySlot: new Map(),
      }),
    ).toThrow("El cupón no existe.");
  });

  it("crea la reserva de un servicio en una franja válida", () => {
    const product = makeProduct({
      id: "prod-1",
      type: "service",
      calendarEnabled: true,
      capacityPerSlot: 2,
      priceCents: 50000,
    });

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products: new Map([[product.id, product]]),
      items: [
        {
          productId: product.id,
          quantity: 1,
          slotStart: SLOT_START,
          slotEnd: SLOT_END,
          slotLabel: "12:00",
        },
      ],
      takenBySlot: new Map(),
    });

    expect(draft.reservations).toHaveLength(1);
    expect(draft.reservations[0].status).toBe("selected");
    expect(draft.reservations[0].orderId).toBe(draft.orderId);
    expect(draft.items[0].reservationId).toBe(draft.reservations[0].id);
    expect(draft.items[0].slotLabel).toBe("12:00");
  });

  it("exige fecha y hora y rechaza franjas sin lugares", () => {
    const product = makeProduct({
      id: "prod-1",
      type: "service",
      calendarEnabled: true,
      capacityPerSlot: 1,
    });
    const products = new Map([[product.id, product]]);
    const takenBySlot = new Map([
      [reservationSlotKey(product.id, SLOT_START), 1],
    ]);

    expect(() =>
      buildOrderDraft({
        storeId: "store-1",
        reserveOnHolidays: true,
        products,
        items: [{ productId: product.id, quantity: 1 }],
        takenBySlot: new Map(),
      }),
    ).toThrow("Elegí fecha y hora");

    expect(() =>
      buildOrderDraft({
        storeId: "store-1",
        reserveOnHolidays: true,
        products,
        items: [
          {
            productId: product.id,
            quantity: 1,
            slotStart: SLOT_START,
            slotEnd: SLOT_END,
          },
        ],
        takenBySlot,
      }),
    ).toThrow("ya no está disponible");
  });

  it("fuerza cantidad 1 y no descuenta stock en productos digitales", () => {
    const product = makeProduct({
      id: "prod-1",
      type: "digital",
      stock: 0,
      priceCents: 15000,
      digitalFileName: "guia.pdf",
      digitalFilePath: "digital/store-1/guia.pdf",
      digitalFileSize: 2048,
      digitalFileType: "application/pdf",
    });

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products: new Map([[product.id, product]]),
      items: [{ productId: product.id, quantity: 5 }],
      takenBySlot: new Map(),
    });

    expect(draft.items).toHaveLength(1);
    expect(draft.items[0].quantity).toBe(1);
    expect(draft.items[0]).toMatchObject({
      digitalFileName: "guia.pdf",
      digitalFilePath: "digital/store-1/guia.pdf",
      digitalFileSize: 2048,
      digitalFileType: "application/pdf",
    });
    expect(draft.subtotalCents).toBe(15000);
    expect(draft.reservations).toHaveLength(0);
  });

  it("exige archivo en un producto digital", () => {
    const product = makeProduct({
      id: "prod-1",
      type: "digital",
      stock: 0,
      digitalFilePath: null,
    });

    expect(() =>
      buildOrderDraft({
        storeId: "store-1",
        reserveOnHolidays: true,
        products: new Map([[product.id, product]]),
        items: [{ productId: product.id, quantity: 1 }],
        takenBySlot: new Map(),
      }),
    ).toThrow("no tiene un archivo disponible");
  });

  it("ignora el envío cuando el carrito es solo digital", () => {
    const product = makeProduct({
      id: "prod-1",
      type: "digital",
      stock: 0,
      priceCents: 15000,
      digitalFilePath: "digital/store-1/guia.pdf",
    });

    const draft = buildOrderDraft({
      storeId: "store-1",
      reserveOnHolidays: true,
      products: new Map([[product.id, product]]),
      items: [{ productId: product.id, quantity: 1 }],
      shipping: {
        deliveredType: "D",
        productType: "CP",
        productName: "Correo Argentino Clásico",
        costCents: 120000,
        address: {
          streetName: "Av. Corrientes",
          streetNumber: "1234",
          floor: null,
          apartment: null,
          city: "CABA",
          province: "CABA",
          provinceCode: "C",
          postalCode: "C1425ABC",
        },
      },
      takenBySlot: new Map(),
    });

    expect(draft.shipping).toBeNull();
    expect(draft.totalCents).toBe(15000);
  });
});
