import { NextResponse } from "next/server";
import { getCoupon, setCouponActive, updateCoupon } from "@/lib/data/db";
import { getSession } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const coupon = await getCoupon(id);

  if (!coupon || coupon.storeId !== session.storeId) {
    return NextResponse.json(
      { error: "Cupón no encontrado." },
      { status: 404 },
    );
  }

  try {
    const body = (await request.json()) as {
      active?: unknown;
      singleUse?: unknown;
    };

    let updated = coupon;

    if (typeof body.active === "boolean") {
      updated = await setCouponActive(coupon.id, body.active);
    } else if (typeof body.singleUse !== "boolean") {
      return NextResponse.json(
        {
          error:
            "Indicá si el cupón queda activo o si pasa a ser de uso único.",
        },
        { status: 400 },
      );
    }

    if (typeof body.singleUse === "boolean") {
      updated = await updateCoupon(coupon.id, {
        maxUses: body.singleUse ? 1 : null,
      });
    }

    return NextResponse.json({ coupon: updated });
  } catch (error) {
    console.error("update coupon error", error);
    return NextResponse.json(
      { error: "No pudimos actualizar el cupón." },
      { status: 500 },
    );
  }
}
