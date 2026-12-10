import { NextResponse } from "next/server";
import {
  getOrder,
  getStoreById,
  markOrderFailed,
  markOrderPaid,
} from "@/lib/data/db";
import { afterOrderPaid } from "@/lib/micorreo-server";
import { getValidMpToken } from "@/lib/mercadopago-token";

interface PaymentPayload {
  id?: string | number;
  status?: string;
  external_reference?: string;
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const storeId = url.searchParams.get("store");
  const queryTopic = url.searchParams.get("topic") ?? url.searchParams.get("type");
  const queryId = url.searchParams.get("id") ?? url.searchParams.get("data.id");

  let paymentId = queryId;
  let topic = queryTopic;

  try {
    const body = (await request.json()) as {
      type?: string;
      action?: string;
      data?: { id?: string | number };
    };
    if (body.data?.id) paymentId = String(body.data.id);
    if (body.type) topic = body.type;
  } catch {
    // Mercado Pago may send an empty body
  }

  if (!storeId || !paymentId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  if (topic && !String(topic).includes("payment")) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const store = await getStoreById(storeId);
  if (!store) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const accessToken = await getValidMpToken(store);
  if (!accessToken) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      console.error("mercadopago webhook fetch failed", await response.text());
      return NextResponse.json({ ok: true });
    }

    const payment = (await response.json()) as PaymentPayload;

    if (!payment.external_reference) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // El webhook identifica la tienda por query string. El pedido referenciado
    // por el pago debe pertenecer a esa misma tienda: nunca se confía en el
    // external_reference por sí solo.
    const order = await getOrder(payment.external_reference);
    if (!order || order.storeId !== store.id) {
      console.error("mercadopago webhook order/store mismatch", {
        storeId: store.id,
        orderId: payment.external_reference,
      });
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (payment.status === "approved") {
      await markOrderPaid(order.id);
      await afterOrderPaid(order.id);
    } else if (payment.status === "rejected" || payment.status === "cancelled") {
      await markOrderFailed(order.id);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("mercadopago webhook error", error);
    return NextResponse.json({ ok: true });
  }
}

export async function GET() {
  return NextResponse.json({ ok: true });
}
