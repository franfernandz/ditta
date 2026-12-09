import { NextResponse } from "next/server";
import { cancelOrder, getOrder } from "@/lib/data/db";
import { getSession } from "@/lib/session";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const order = await getOrder(id);

  if (!order || order.storeId !== session.storeId) {
    return NextResponse.json(
      { error: "Pedido no encontrado." },
      { status: 404 },
    );
  }

  if (order.paymentMethod !== "transfer") {
    return NextResponse.json(
      { error: "Este pedido no se paga por transferencia." },
      { status: 400 },
    );
  }

  if (order.status === "paid") {
    return NextResponse.json(
      { error: "El pedido ya está pagado; no se puede cancelar." },
      { status: 400 },
    );
  }

  if (order.status === "cancelled") {
    return NextResponse.json({ status: "cancelled" });
  }

  if (order.status !== "pending_payment") {
    return NextResponse.json(
      { error: "El pedido ya no está pendiente de pago." },
      { status: 400 },
    );
  }

  const updated = await cancelOrder(order.id);
  return NextResponse.json({ status: updated.status });
}
