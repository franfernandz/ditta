import { NextResponse } from "next/server";
import { getCouponByCode, getStoreBySlug, listProducts } from "@/lib/data/db";
import { describeCouponDiscount, evaluateCoupon } from "@/lib/coupons";

interface Body {
  storeSlug?: string;
  code?: string;
  items?: Array<{ productId?: string; quantity?: number }>;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const slug = body.storeSlug?.trim() ?? "";
    const code = body.code?.trim() ?? "";
    const items = body.items ?? [];

    if (!slug) {
      return NextResponse.json({ error: "Tienda inválida." }, { status: 400 });
    }

    if (!code) {
      return NextResponse.json(
        { valid: false, message: "Ingresá un código de cupón." },
        { status: 400 },
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { valid: false, message: "Tu carrito está vacío." },
        { status: 400 },
      );
    }

    const store = await getStoreBySlug(slug);
    if (!store || store.status !== "active") {
      return NextResponse.json(
        { valid: false, message: "La tienda no está disponible." },
        { status: 404 },
      );
    }

    const products = await listProducts(store.id, true);
    const byId = new Map(products.map((product) => [product.id, product]));

    let subtotalCents = 0;
    const lines = [];

    for (const item of items) {
      const product = byId.get(item.productId ?? "");
      if (!product || product.status !== "active") continue;

      const quantity = Math.max(1, Math.floor(Number(item.quantity ?? 1)));
      subtotalCents += product.priceCents * quantity;
      lines.push({
        productId: product.id,
        unitPriceCents: product.priceCents,
        quantity,
      });
    }

    if (lines.length === 0) {
      return NextResponse.json(
        { valid: false, message: "No encontramos los productos del carrito." },
        { status: 400 },
      );
    }

    const coupon = await getCouponByCode(store.id, code);
    if (!coupon) {
      return NextResponse.json(
        { valid: false, message: "El cupón no existe." },
        { status: 404 },
      );
    }

    const evaluation = evaluateCoupon(coupon, lines);

    return NextResponse.json({
      valid: evaluation.ok,
      message: evaluation.message,
      discountCents: evaluation.discountCents,
      eligibleSubtotalCents: evaluation.eligibleSubtotalCents,
      subtotalCents,
      totalCents: Math.max(0, subtotalCents - evaluation.discountCents),
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountLabel: describeCouponDiscount(coupon),
        scope: coupon.scope,
      },
    });
  } catch (error) {
    console.error("coupon validation error", error);
    return NextResponse.json(
      { valid: false, message: "No pudimos validar el cupón." },
      { status: 500 },
    );
  }
}
