import { NextResponse } from "next/server";
import {
  getOrder,
  getStoreById,
  markOrderFailed,
  markOrderPaid,
} from "@/lib/data/db";
import { afterOrderPaid } from "@/lib/micorreo-server";
import { getValidMpToken } from "@/lib/mercadopago-token";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const order = await getOrder(id);

  if (!order) {
    return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  }

  if (order.status === "paid" || order.status === "cancelled") {
    return NextResponse.json({ status: order.status });
  }

  const store = await getStoreById(order.storeId);
  if (!store) {
    return NextResponse.json({ status: order.status });
  }

  const accessToken = await getValidMpToken(store);
  if (!accessToken) {
    return NextResponse.json({ status: order.status });
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(order.id)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json({ status: order.status });
    }

    const data = (await response.json()) as {
      results?: Array<{ status?: string }>;
    };

    const statuses = (data.results ?? []).map((payment) => payment.status);
    if (statuses.includes("approved")) {
      await markOrderPaid(order.id);
      await afterOrderPaid(order.id);
      return NextResponse.json({ status: "paid" });
    }

    if (statuses.some((status) => status === "rejected" || status === "cancelled")) {
      await markOrderFailed(order.id);
      return NextResponse.json({ status: "failed" });
    }

    return NextResponse.json({ status: order.status });
  } catch (error) {
    console.error("order sync error", error);
    return NextResponse.json({ status: order.status });
  }
}
