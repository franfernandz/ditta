
import { NextResponse } from "next/server";
import { getStoreSession } from "@/lib/session";
import { createMercadoPagoSubscription } from "@/lib/mercadopago-subscriptions";
import type { StoreSubscriptionInterval } from "@/lib/types";

export async function POST(request: Request) {
  const session = await getStoreSession();

  if (!session) {
    return NextResponse.json(
      { error: "No autorizado." },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as {
      planInterval?: unknown;
      payerEmail?: unknown;
    };

    if (
      body.planInterval !== "monthly" &&
      body.planInterval !== "annual"
    ) {
      return NextResponse.json(
        { error: "El período de suscripción no es válido." },
        { status: 400 },
      );
    }

    if (
      typeof body.payerEmail !== "string" ||
      !body.payerEmail.trim()
    ) {
      return NextResponse.json(
        { error: "Ingresá el email de facturación." },
        { status: 400 },
      );
    }

    const result = await createMercadoPagoSubscription({
      storeId: session.storeId,
      planInterval: body.planInterval as StoreSubscriptionInterval,
      payerEmail: body.payerEmail,
    });

    return NextResponse.json({
      ok: true,
      initPoint: result.initPoint,
      subscription: result.subscription,
    });
  } catch (error) {
    console.error("create subscription error", error);

    const message =
      error instanceof Error
        ? error.message
        : "No pudimos iniciar la suscripción.";

    return NextResponse.json(
      { error: message },
      { status: 400 },
    );
  }
}
