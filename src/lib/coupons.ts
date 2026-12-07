import { formatARS } from "@/lib/currency";
import type {
  Coupon,
  CouponDiscountType,
  CouponScope,
  CouponStatus,
} from "@/lib/types";

export const COUPON_CODE_PATTERN = /^[A-Z0-9_-]{3,24}$/;

export function normalizeCouponCode(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Devuelve un mensaje de error o null si el código es válido. */
export function validateCouponCode(value: string): string | null {
  if (!value) return "Ingresá un código de cupón.";
  if (!COUPON_CODE_PATTERN.test(value)) {
    return "El código debe tener entre 3 y 24 caracteres: letras, números, guiones o guiones bajos.";
  }
  return null;
}

export interface CouponDraft {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  scope: CouponScope;
  productIds: string[];
  expiresAt: string | null;
  maxUses: number | null;
}

/** Devuelve un mensaje de error o null si el cupón es válido. */
export function validateCouponDraft(draft: CouponDraft): string | null {
  const codeError = validateCouponCode(draft.code);
  if (codeError) return codeError;

  if (draft.discountType === "percent") {
    if (
      !Number.isInteger(draft.discountValue) ||
      draft.discountValue < 1 ||
      draft.discountValue > 100
    ) {
      return "El porcentaje de descuento debe ser un número entero entre 1 y 100.";
    }
  } else if (
    !Number.isInteger(draft.discountValue) ||
    draft.discountValue <= 0
  ) {
    return "El descuento fijo debe ser mayor a $0.";
  }

  if (draft.scope === "items" && draft.productIds.length === 0) {
    return "Elegí al menos un producto o servicio para el cupón.";
  }

  if (draft.expiresAt) {
    const time = new Date(draft.expiresAt).getTime();
    if (!Number.isFinite(time)) {
      return "La fecha de vencimiento no es válida.";
    }
  }

  if (
    draft.maxUses !== null &&
    (!Number.isInteger(draft.maxUses) || draft.maxUses < 1)
  ) {
    return "La cantidad máxima de usos debe ser un número entero mayor a 0.";
  }

  return null;
}

/** Un cupón es de uso único cuando admite una sola compra en total. */
export function isSingleUseCoupon(coupon: Coupon): boolean {
  return coupon.maxUses === 1;
}

export function couponStatus(coupon: Coupon, now: Date = new Date()): CouponStatus {
  if (!coupon.active) return "inactive";
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return "exhausted";
  }
  return "active";
}

export function describeCouponUses(coupon: Coupon): string {
  if (coupon.maxUses === 1) {
    return coupon.usedCount >= 1 ? "Uso único agotado" : "Uso único";
  }
  return coupon.maxUses !== null
    ? `${coupon.usedCount}/${coupon.maxUses} usos`
    : `${coupon.usedCount} usos`;
}

export function describeCouponDiscount(coupon: Coupon): string {
  if (coupon.discountType === "percent") {
    return `${coupon.discountValue}%`;
  }
  return formatARS(coupon.discountValue);
}

export function describeCouponScope(coupon: Coupon, itemNames: string[]): string {
  if (coupon.scope === "store") return "Toda la tienda";
  if (itemNames.length === 0) return `${coupon.productIds.length} ítems`;
  return itemNames.join(", ");
}

export interface CouponLine {
  productId: string;
  unitPriceCents: number;
  quantity: number;
}

export interface CouponEvaluation {
  ok: boolean;
  discountCents: number;
  eligibleSubtotalCents: number;
  message: string;
}

export function evaluateCoupon(
  coupon: Coupon,
  lines: CouponLine[],
  now: Date = new Date(),
): CouponEvaluation {
  const status = couponStatus(coupon, now);

  if (status === "inactive") {
    return {
      ok: false,
      discountCents: 0,
      eligibleSubtotalCents: 0,
      message: "El cupón no está activo.",
    };
  }

  if (status === "expired") {
    return {
      ok: false,
      discountCents: 0,
      eligibleSubtotalCents: 0,
      message: "El cupón venció.",
    };
  }

  if (status === "exhausted") {
    return {
      ok: false,
      discountCents: 0,
      eligibleSubtotalCents: 0,
      message: isSingleUseCoupon(coupon)
        ? "El cupón es de uso único y ya fue utilizado."
        : "El cupón alcanzó su límite de usos.",
    };
  }

  const eligible = lines.filter(
    (line) =>
      coupon.scope === "store" || coupon.productIds.includes(line.productId),
  );

  const eligibleSubtotalCents = eligible.reduce(
    (sum, line) => sum + line.unitPriceCents * line.quantity,
    0,
  );

  if (eligibleSubtotalCents <= 0) {
    return {
      ok: false,
      discountCents: 0,
      eligibleSubtotalCents: 0,
      message: "El cupón no aplica a los productos de tu carrito.",
    };
  }

  const rawDiscount =
    coupon.discountType === "percent"
      ? Math.round((eligibleSubtotalCents * coupon.discountValue) / 100)
      : coupon.discountValue;

  const discountCents = Math.min(
    eligibleSubtotalCents,
    Math.max(0, rawDiscount),
  );

  return {
    ok: true,
    discountCents,
    eligibleSubtotalCents,
    message: `Cupón ${coupon.code} aplicado: ${formatARS(discountCents)} de descuento.`,
  };
}
