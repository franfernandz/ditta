import { NextResponse } from "next/server";
import { getStoreBySlug } from "@/lib/data/db";
import { MiCorreoError } from "@/lib/micorreo";
import { quoteShippingForStore } from "@/lib/micorreo-server";
import type { ShippingDeliveryType } from "@/lib/types";

interface Body {
  storeSlug?: string;
  postalCode?: string;
  province?: string;
  deliveredType?: string;
  units?: number;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const slug = body.storeSlug?.trim() ?? "";
    const store = slug ? await getStoreBySlug(slug) : null;

    if (!store) {
      return NextResponse.json(
        { error: "Tienda no encontrada." },
        { status: 404 },
      );
    }

    const deliveredType: ShippingDeliveryType =
      body.deliveredType === "S" ? "S" : "D";
    const units = Number.isInteger(body.units)
      ? Math.max(1, Math.min(999, body.units as number))
      : 1;

    const quotes = await quoteShippingForStore(store, {
      postalCode: body.postalCode,
      province: body.province,
      deliveredType,
      units,
    });

    return NextResponse.json({ quotes });
  } catch (error) {
    if (error instanceof MiCorreoError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("shipping quote error", error);
    return NextResponse.json(
      { error: "No pudimos cotizar el envío." },
      { status: 500 },
    );
  }
}
