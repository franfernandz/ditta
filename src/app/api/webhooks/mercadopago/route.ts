
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  getOrder,
  getStoreById,
  getStoreSubscriptionByMpPreapprovalId,
  markOrderFailed,
  markOrderPaid,
  updateStore,
  updateStoreSubscription,
} from "@/lib/data/db";
import { afterOrderPaid } from "@/lib/micorreo-server";
import { getValidMpToken } from "@/lib/mercadopago-token";
import {
  getMercadoPagoAuthorizedPayment,
  getMercadoPagoSubscription,
  mapMercadoPagoSubscriptionStatus,
} from "@/lib/mercadopago-subscriptions";

interface PaymentPayload {
  id?: string | number;
  status?: string;
  external_reference?: string;
}

function isValidMpSignature(
  signature: string | null,
  requestId: string | null,
  dataId: string | null,
  secret: string,
): boolean {
  if (!signature || !requestId || !dataId || !secret) return false;

  const parts = signature.split(",");
  let ts: string | undefined;
  let receivedHash: string | undefined;

  for (const part of parts) {
    const [key, value] = part.trim().split("=", 2);

    if (key === "ts") ts = value;
    if (key === "v1") receivedHash = value;
  }

  if (!ts || !receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    return false;
  }

  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;

  const calculatedHash = createHmac("sha256", secret)
    .update(manifest)
    .digest();

  const receivedBuffer = Buffer.from(receivedHash, "hex");

  return (
    calculatedHash.length === receivedBuffer.length &&
    timingSafeEqual(calculatedHash, receivedBuffer)
  );
}

async function handleSubscriptionPreapproval(
  preapprovalId: string,
) {
  // Consultamos el estado real en Mercado Pago.
  const mpSubscription =
    await getMercadoPagoSubscription(preapprovalId);

  if (!mpSubscription.external_reference) {
    return { ok: true, ignored: true };
  }

  // Buscamos la suscripción local por su ID de Mercado Pago.
  const subscription =
    await getStoreSubscriptionByMpPreapprovalId(preapprovalId);

  if (!subscription) {
    console.error(
      "Mercado Pago subscription not found locally",
      preapprovalId,
    );

    return { ok: true, ignored: true };
  }

  // Verificamos que ambos registros correspondan.
  if (subscription.id !== mpSubscription.external_reference) {
    console.error("Mercado Pago subscription reference mismatch", {
      preapprovalId,
      localId: subscription.id,
      externalReference: mpSubscription.external_reference,
    });

    return { ok: true, ignored: true };
  }

  const status = mapMercadoPagoSubscriptionStatus(
    mpSubscription.status,
  );

  await updateStoreSubscription(subscription.id, {
    status,
    nextPaymentDate: mpSubscription.next_payment_date ?? null,
    ...(status === "cancelled" && !subscription.cancelledAt
      ? { cancelledAt: new Date().toISOString() }
      : {}),
  });

  // La pausa suspende Premium inmediatamente.
  if (status === "paused") {
    const store = await getStoreById(subscription.storeId);

    if (store && store.plan !== "trial") {
      await updateStore(store.id, { plan: "trial" });
    }
  }

  // Una autorización NO activa Premium.
  // La activación se hará al confirmar un pago aprobado.

  return { ok: true };
}

function calculatePaidThrough(
  debitDate: string,
  interval: "monthly" | "annual",
): string | null {
  const match = debitDate.match(
    /^(\d{4})-(\d{2})-(\d{2})(.*)$/,
  );

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const extra = match[4];

  const monthsToAdd = interval === "monthly" ? 1 : 12;

  const target = new Date(
    Date.UTC(year, month - 1 + monthsToAdd, 1),
  );

  const targetYear = target.getUTCFullYear();
  const targetMonth = target.getUTCMonth() + 1;

  const lastDay = new Date(
    Date.UTC(targetYear, targetMonth, 0),
  ).getUTCDate();

  const targetDay = Math.min(day, lastDay);

  const pad = (value: number) =>
    String(value).padStart(2, "0");

  return (
    `${targetYear}-${pad(targetMonth)}-${pad(targetDay)}` +
    extra
  );
}

async function handleSubscriptionAuthorizedPayment(
  authorizedPaymentId: string,
) {
  // Consultamos la factura real en Mercado Pago.
  const payment =
    await getMercadoPagoAuthorizedPayment(authorizedPaymentId);

  // La factura puede estar programada, pendiente o rechazada.
  // Solo activamos Premium si el pago asociado fue aprobado.
  if (payment.payment?.status !== "approved") {
    return { ok: true, ignored: true };
  }

  if (!payment.preapproval_id) {
    console.error(
      "Authorized payment without preapproval ID",
      authorizedPaymentId,
    );

    return { ok: true, ignored: true };
  }

  // Buscamos la suscripción local correspondiente.
  const subscription =
    await getStoreSubscriptionByMpPreapprovalId(
      payment.preapproval_id,
    );

  if (!subscription) {
    console.error(
      "Subscription not found for authorized payment",
      {
        authorizedPaymentId,
        preapprovalId: payment.preapproval_id,
      },
    );

    return { ok: true, ignored: true };
  }

  // La pausa suspende Premium inmediatamente.
  if (subscription.status === "paused") {
    return { ok: true, ignored: true };
  }

  // Consultamos la suscripción para obtener el próximo débito.
const mpSubscription =
  await getMercadoPagoSubscription(payment.preapproval_id);

if (mpSubscription.external_reference !== subscription.id) {
  console.error("Subscription reference mismatch", {
    preapprovalId: payment.preapproval_id,
    localId: subscription.id,
    externalReference: mpSubscription.external_reference,
  });

  return { ok: true, ignored: true };
}

// El próximo débito marca el fin del período abonado.
// Si la suscripción fue cancelada y MP no informa esa fecha,
// calculamos el período desde la fecha de débito de la factura.
const paidThrough =
  mpSubscription.next_payment_date ??
  (payment.debit_date
    ? calculatePaidThrough(
        payment.debit_date,
        subscription.planInterval,
      )
    : null);

if (!paidThrough) {
  throw new Error(
    "No pudimos determinar el período abonado de la suscripción.",
  );
}

await updateStoreSubscription(subscription.id, {
  paidThrough,
});

  const store = await getStoreById(subscription.storeId);

  if (!store) {
    return { ok: true, ignored: true };
  }

  // Un pago aprobado habilita Premium.
  // La operación es idempotente: repetir el webhook no duplica nada.
  if (store.plan !== "pro") {
    await updateStore(store.id, { plan: "pro" });
  }

  return { ok: true };
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const storeId = url.searchParams.get("store");
    const dataId = url.searchParams.get("data.id");

    const secret = process.env.MP_WEBHOOK_SECRET;

    if (!secret) {
      console.error("MP_WEBHOOK_SECRET is not configured");
      return NextResponse.json(
        { error: "Webhook not configured" },
        { status: 500 },
      );
    }

    const validSignature = isValidMpSignature(
      request.headers.get("x-signature"),
      request.headers.get("x-request-id"),
      dataId,
      secret,
    );

    if (!validSignature) {
      console.error("mercadopago webhook invalid signature");
      return NextResponse.json(
        { error: "Invalid signature" },
        { status: 401 },
      );
    }

    let topic =
      url.searchParams.get("topic") ??
      url.searchParams.get("type");

    let paymentId = dataId;

    try {
      const body = (await request.json()) as {
        type?: string;
        action?: string;
        data?: { id?: string | number };
      };

      if (body.data?.id) paymentId = String(body.data.id);
      if (body.type) topic = body.type;
    } catch {
      // Mercado Pago may send an empty body.
    }

    const normalizedTopic = String(topic ?? "").toLowerCase();

if (normalizedTopic.includes("subscription_preapproval")) {
  if (!paymentId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  await handleSubscriptionPreapproval(paymentId);

  return NextResponse.json({ ok: true });
}

// Este evento lo incorporaremos en el siguiente paso.
// Nunca debe entrar en el procesamiento de ventas.
if (normalizedTopic.includes("subscription_authorized_payment")) {
  if (!paymentId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  await handleSubscriptionAuthorizedPayment(paymentId);

  return NextResponse.json({ ok: true });
}

if (!storeId || !paymentId) {
  return NextResponse.json({ ok: true, ignored: true });
}

    if (topic && !String(topic).toLowerCase().includes("payment")) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const store = await getStoreById(storeId);

    if (!store) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const accessToken = await getValidMpToken(store);

    if (!accessToken) {
      console.error("mercadopago webhook: store token unavailable");
      return NextResponse.json(
        { error: "Store token unavailable" },
        { status: 503 },
      );
    }

    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      console.error(
        "mercadopago webhook fetch failed",
        response.status,
        await response.text(),
      );

      return NextResponse.json(
        { error: "Could not retrieve payment" },
        { status: 502 },
      );
    }

    const payment = (await response.json()) as PaymentPayload;

    if (!payment.external_reference) {
      return NextResponse.json({ ok: true, ignored: true });
    }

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
    } else if (
      payment.status === "rejected" ||
      payment.status === "cancelled"
    ) {
      await markOrderFailed(order.id);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("mercadopago webhook error", error);

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 },
    );
  }
}

export async function GET() {
  return NextResponse.json({ ok: true });
}
