import { describe, expect, it } from "vitest";
import {
  couponStatus,
  describeCouponDiscount,
  describeCouponUses,
  evaluateCoupon,
  isSingleUseCoupon,
  normalizeCouponCode,
  validateCouponCode,
  validateCouponDraft,
} from "@/lib/coupons";
import type { Coupon } from "@/lib/types";

export function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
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

const lines = [
  { productId: "prod-1", unitPriceCents: 850000, quantity: 1 },
  { productId: "prod-2", unitPriceCents: 620000, quantity: 2 },
];

describe("normalizeCouponCode y validateCouponCode", () => {
  it("normaliza a mayúsculas y recorta espacios", () => {
    expect(normalizeCouponCode("  verano2026 ")).toBe("VERANO2026");
  });

  it("rechaza códigos vacíos o con caracteres inválidos", () => {
    expect(validateCouponCode("")).toContain("Ingresá");
    expect(validateCouponCode("AB")).toContain("3 y 24");
    expect(validateCouponCode("VERANO 2026")).toContain("3 y 24");
    expect(validateCouponCode("VERANO-2026")).toBeNull();
    expect(validateCouponCode("VERANO_2026")).toBeNull();
  });
});

describe("couponStatus", () => {
  const now = new Date("2026-11-30T12:00:00.000Z");

  it("detecta activo, inactivo, vencido y agotado", () => {
    expect(couponStatus(makeCoupon(), now)).toBe("active");
    expect(couponStatus(makeCoupon({ active: false }), now)).toBe("inactive");
    expect(
      couponStatus(
        makeCoupon({ expiresAt: "2026-11-29T23:59:59.000Z" }),
        now,
      ),
    ).toBe("expired");
    expect(
      couponStatus(makeCoupon({ maxUses: 2, usedCount: 2 }), now),
    ).toBe("exhausted");
  });
});

describe("evaluateCoupon", () => {
  it("aplica un porcentaje sobre el subtotal elegible", () => {
    const result = evaluateCoupon(makeCoupon(), lines);
    expect(result.ok).toBe(true);
    expect(result.eligibleSubtotalCents).toBe(2090000);
    expect(result.discountCents).toBe(209000);
  });

  it("aplica un monto fijo sin superar el subtotal elegible", () => {
    const fixed = evaluateCoupon(
      makeCoupon({ discountType: "fixed", discountValue: 50000 }),
      lines,
    );
    expect(fixed.discountCents).toBe(50000);

    const capped = evaluateCoupon(
      makeCoupon({ discountType: "fixed", discountValue: 99000000 }),
      lines,
    );
    expect(capped.discountCents).toBe(2090000);
  });

  it("solo considera los ítems del alcance", () => {
    const result = evaluateCoupon(
      makeCoupon({
        scope: "items",
        productIds: ["prod-1"],
        discountType: "fixed",
        discountValue: 100000,
      }),
      lines,
    );
    expect(result.ok).toBe(true);
    expect(result.eligibleSubtotalCents).toBe(850000);
    expect(result.discountCents).toBe(100000);
  });

  it("rechaza cuando ningún ítem entra en el alcance", () => {
    const result = evaluateCoupon(
      makeCoupon({ scope: "items", productIds: ["prod-9"] }),
      lines,
    );
    expect(result.ok).toBe(false);
    expect(result.discountCents).toBe(0);
    expect(result.message).toContain("no aplica");
  });

  it("rechaza cupones vencidos, inactivos o agotados", () => {
    const now = new Date("2026-11-30T12:00:00.000Z");
    expect(
      evaluateCoupon(makeCoupon({ active: false }), lines, now).message,
    ).toContain("no está activo");
    expect(
      evaluateCoupon(
        makeCoupon({ expiresAt: "2026-11-29T23:59:59.000Z" }),
        lines,
        now,
      ).message,
    ).toContain("venció");
    expect(
      evaluateCoupon(
        makeCoupon({ maxUses: 2, usedCount: 2 }),
        lines,
        now,
      ).message,
    ).toContain("límite");
  });

  it("describe el descuento para la interfaz", () => {
    expect(describeCouponDiscount(makeCoupon())).toBe("10%");
    expect(
      describeCouponDiscount(
        makeCoupon({ discountType: "fixed", discountValue: 200000 }),
      ),
    ).toContain("2.000");
  });

  it("identifica y distingue los cupones de uso único", () => {
    const single = makeCoupon({ maxUses: 1 });
    expect(isSingleUseCoupon(single)).toBe(true);
    expect(isSingleUseCoupon(makeCoupon({ maxUses: 10 }))).toBe(false);
    expect(describeCouponUses(single)).toBe("Uso único");
    expect(
      describeCouponUses({ ...single, usedCount: 1 }),
    ).toBe("Uso único agotado");
    expect(describeCouponUses(makeCoupon({ maxUses: 10, usedCount: 2 }))).toBe(
      "2/10 usos",
    );

    const exhausted = evaluateCoupon({ ...single, usedCount: 1 }, lines);
    expect(exhausted.ok).toBe(false);
    expect(exhausted.message).toContain("uso único");
  });
});

describe("validateCouponDraft", () => {
  const base = {
    code: "VERANO",
    discountType: "percent" as const,
    discountValue: 15,
    scope: "store" as const,
    productIds: [],
    expiresAt: null,
    maxUses: null,
  };

  it("acepta un cupón válido", () => {
    expect(validateCouponDraft(base)).toBeNull();
  });

  it("valida el porcentaje y el monto fijo", () => {
    expect(validateCouponDraft({ ...base, discountValue: 0 })).toContain("1 y 100");
    expect(validateCouponDraft({ ...base, discountValue: 101 })).toContain(
      "1 y 100",
    );
    expect(
      validateCouponDraft({
        ...base,
        discountType: "fixed",
        discountValue: 0,
      }),
    ).toContain("mayor a $0");
  });

  it("exige ítems cuando el alcance es específico", () => {
    expect(
      validateCouponDraft({ ...base, scope: "items", productIds: [] }),
    ).toContain("al menos un producto");
  });

  it("valida vencimiento y usos", () => {
    expect(
      validateCouponDraft({ ...base, expiresAt: "no-es-fecha" }),
    ).toContain("fecha");
    expect(validateCouponDraft({ ...base, maxUses: 0 })).toContain("usos");
    expect(validateCouponDraft({ ...base, maxUses: 10 })).toBeNull();
  });
});
