import { NextResponse } from "next/server";
import {
  getStoreById,
  markOrderFailed,
  markOrderPaid,
} from "@/lib/data/db";
import { afterOrderPaid } from "@/lib/micorreo-server";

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
  if (!store?.mpAccessToken) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  try {
    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: { Authorization: `Bearer ${store.mpAccessToken}` },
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

    if (payment.status === "approved") {
      await markOrderPaid(payment.external_reference);
      await afterOrderPaid(payment.external_reference);
    } else if (payment.status === "rejected" || payment.status === "cancelled") {
      await markOrderFailed(payment.external_reference);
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
