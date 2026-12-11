import { NextResponse } from "next/server";
import {
  createOrder,
  getProduct,
  getStoreBySlug,
  markOrderFailed,
  setOrderPreference,
} from "@/lib/data/db";
import { isDemoMode } from "@/lib/demo";
import { createMercadoPagoPreference } from "@/lib/mercadopago";
import { getValidMpToken, hasMpConnection } from "@/lib/mercadopago-token";
import { MiCorreoError } from "@/lib/micorreo";
import { revalidateShipping, shippingUnits } from "@/lib/micorreo-server";
import { isMiCorreoConfigured } from "@/lib/shipping";
import { absoluteUrl } from "@/lib/utils";
import { assertCanSell, isTrialLimitError } from "@/lib/trial-server";

interface Body {
  storeSlug?: string;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
    deliveryNotes?: string;
  };
  items?: Array<{
    productId?: string;
    quantity?: number;
    slotStart?: string;
    slotEnd?: string;
    slotLabel?: string;
  }>;
  couponCode?: string;
  paymentMethod?: string;
  shipping?: {
    deliveredType?: string;
    productType?: string;
    address?: {
      streetName?: string;
      streetNumber?: string;
      floor?: string | null;
      apartment?: string | null;
      city?: string;
      province?: string;
      postalCode?: string;
      agencyCode?: string | null;
      agencyName?: string | null;
    };
  };
}

export async function POST(request: Request) {
  let orderId: string | null = null;

  try {
    const body = (await request.json()) as Body;
    const slug = body.storeSlug?.trim() ?? "";
    const customer = body.customer ?? {};
    const items = body.items ?? [];

    const name = customer.name?.trim() ?? "";
    const email = customer.email?.trim() ?? "";
    const phone = customer.phone?.trim() ?? "";
    const paymentMethod =
      body.paymentMethod === "transfer"
        ? "transfer"
        : body.paymentMethod === "mercadopago" || !body.paymentMethod
          ? "mercadopago"
          : null;

    if (!paymentMethod) {
      return NextResponse.json(
        { error: "El medio de pago elegido no es válido." },
        { status: 400 },
      );
    }

    if (!slug) {
      return NextResponse.json({ error: "Tienda inválida." }, { status: 400 });
    }

    if (!name || !email || !phone) {
      return NextResponse.json(
        { error: "Completá nombre, email y teléfono." },
        { status: 400 },
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Ingresá un email válido." },
        { status: 400 },
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { error: "El carrito está vacío." },
        { status: 400 },
      );
    }

    const store = await getStoreBySlug(slug);
    if (!store || store.status !== "active") {
      return NextResponse.json(
        { error: "La tienda no está disponible." },
        { status: 404 },
      );
    }

    await assertCanSell(store.id);

    const normalizedItems = items.map((item) => ({
      productId: item.productId ?? "",
      quantity: Number(item.quantity ?? 1),
      slotStart: item.slotStart,
      slotEnd: item.slotEnd,
      slotLabel: item.slotLabel,
    }));

    // El envío solo se cotiza si el carrito tiene al menos un ítem físico.
    const resolvedProducts = await Promise.all(
      normalizedItems.map((item) => getProduct(item.productId)),
    );
    const physicalItems = normalizedItems.filter(
      (_item, index) => resolvedProducts[index]?.type !== "digital",
    );

    let shipping = null;

    if (isMiCorreoConfigured(store) && physicalItems.length > 0) {
      shipping = await revalidateShipping(
        store,
        body.shipping ?? {},
        shippingUnits(physicalItems),
      );
    }

    const order = await createOrder(
      store.id,
      {
        name,
        email,
        phone,
        deliveryNotes: customer.deliveryNotes?.trim() || undefined,
      },
      normalizedItems,
      body.couponCode?.trim() || null,
      paymentMethod,
      shipping,
    );
    orderId = order.id;

    if (order.totalCents === 0) {
      return NextResponse.json({ orderId: order.id, free: true });
    }

    if (paymentMethod === "transfer") {
      return NextResponse.json({ orderId: order.id, transfer: true });
    }

    if (hasMpConnection(store)) {
      const mpAccessToken = await getValidMpToken(store);
      if (!mpAccessToken) {
        await markOrderFailed(order.id);
        return NextResponse.json(
          {
            error:
              "La conexión con Mercado Pago venció. La tienda tiene que reconectarla desde Ajustes.",
          },
          { status: 502 },
        );
      }

      const preference = await createMercadoPagoPreference(
        store,
        order,
        absoluteUrl("/"),
        mpAccessToken,
      );

      if (!preference) {
        await markOrderFailed(order.id);
        return NextResponse.json(
          {
            error:
              "No pudimos conectar con Mercado Pago. Intentá de nuevo en unos minutos.",
          },
          { status: 502 },
        );
      }

      await setOrderPreference(order.id, preference.preferenceId);
      return NextResponse.json({
        orderId: order.id,
        initPoint: preference.initPoint,
      });
    }

    if (isDemoMode()) {
      return NextResponse.json({ orderId: order.id, demo: true });
    }

    await markOrderFailed(order.id);
    return NextResponse.json(
      {
        error:
          "La tienda todavía no conectó su cuenta de Mercado Pago. Escribile para coordinar la compra.",
      },
      { status: 400 },
    );
  } catch (error) {
    if (isTrialLimitError(error)) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    if (error instanceof MiCorreoError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    const message =
      error instanceof Error ? error.message : "No pudimos crear el pedido.";
    console.error("checkout error", error);

    if (orderId) {
      try {
        await markOrderFailed(orderId);
      } catch {
        // best effort
      }
    }

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
