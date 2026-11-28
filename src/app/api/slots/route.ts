import { NextResponse } from "next/server";
import { getProduct, getStoreById, listReservations } from "@/lib/data/db";
import { blocksForDate } from "@/lib/availability";
import { isArgentineHoliday } from "@/lib/holidays";
import { availableSlots, isReservationDayBlocked } from "@/lib/slots";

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

  const store = await getStoreById(product.storeId);
  const reserveOnHolidays = store?.reserveOnHolidays ?? true;
  const holiday = isArgentineHoliday(date);
  const holidayBlocked = isReservationDayBlocked(date, { reserveOnHolidays });

  const reservations = holidayBlocked
    ? []
    : await listReservations(product.storeId, product.id);

  const slots = availableSlots(product, date, reservations, {
    reserveOnHolidays,
  });

  return NextResponse.json({
    slots,
    holiday,
    dayEnabled: blocksForDate(product.availability, date).length > 0,
    reason: holidayBlocked
      ? "holiday"
      : blocksForDate(product.availability, date).length === 0
        ? "day_disabled"
        : slots.length === 0
          ? "no_slots"
          : null,
  });
}
