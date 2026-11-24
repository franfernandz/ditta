import { NextResponse } from "next/server";
import { getProduct, listReservations } from "@/lib/data/db";
import { availableSlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const productId = url.searchParams.get("productId");
  const date = url.searchParams.get("date");

  if (!productId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Indicá producto y fecha válidos." },
      { status: 400 },
    );
  }

  const product = await getProduct(productId);
  if (!product || product.status !== "active") {
    return NextResponse.json(
      { error: "Producto no disponible." },
      { status: 404 },
    );
  }

  const reservations = await listReservations(product.storeId, product.id);

  return NextResponse.json({
    slots: availableSlots(product, date, reservations),
  });
}
