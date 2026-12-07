import { NextResponse } from "next/server";
import { getOrder, markOrderPaid } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { afterOrderPaid } from "@/lib/micorreo-server";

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
    await afterOrderPaid(order.id);
    return NextResponse.json({ status: "paid" });
  }

  if (order.status !== "pending_payment") {
    return NextResponse.json(
      { error: "El pedido ya no está pendiente de pago." },
      { status: 400 },
    );
  }

  const updated = await markOrderPaid(order.id);
  await afterOrderPaid(order.id);
  return NextResponse.json({ status: updated.status });
}
