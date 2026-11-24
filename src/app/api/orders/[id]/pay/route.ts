import { NextResponse } from "next/server";
import { getOrder, markOrderPaid } from "@/lib/data/db";
import { isDemoMode } from "@/lib/demo";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!isDemoMode()) {
    return NextResponse.json(
      { error: "El pago simulado no está disponible." },
      { status: 403 },
    );
  }

  const { id } = await params;
  const order = await getOrder(id);

  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }

  if (order.status === "paid") {
    return NextResponse.json({ status: "paid" });
  }

  await markOrderPaid(order.id);
  return NextResponse.json({ status: "paid" });
}
