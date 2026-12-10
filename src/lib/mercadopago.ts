import type { Order, Store } from "@/lib/types";
import { decryptSecret } from "@/lib/secret-box";

export interface PreferenceResult {
  initPoint: string;
  preferenceId: string;
}

export async function createMercadoPagoPreference(
  store: Store,
  order: Order,
  baseUrl: string,
  accessToken: string | null = null,
): Promise<PreferenceResult | null> {
  const token = accessToken ?? decryptSecret(store.mpAccessToken);
  if (!token) return null;

  const base = baseUrl.replace(/\/$/, "");
  const returnBase = `${base}/${store.slug}/order/${order.id}`;

  try {
    const response = await fetch(
      "https://api.mercadopago.com/checkout/preferences",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: order.items.map((item) => ({
            title: item.name,
            quantity: item.quantity,
            unit_price: item.unitPriceCents / 100,
            currency_id: "ARS",
          })),
          payer: {
            name: order.customerName,
            email: order.customerEmail,
          },
          back_urls: {
            success: `${returnBase}?status=success`,
            failure: `${returnBase}?status=failure`,
            pending: `${returnBase}?status=pending`,
          },
          auto_return: "approved",
          external_reference: order.id,
          notification_url: `${base}/api/webhooks/mercadopago?store=${store.id}`,
          statement_descriptor: store.name.slice(0, 22),
        }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      console.error("Mercado Pago preference error", await response.text());
      return null;
    }

    const data = (await response.json()) as {
      id: string;
      init_point: string;
      sandbox_init_point?: string;
    };

    // Las credenciales y usuarios de prueba deben pasar por el checkout
    // sandbox; las de producción usan el init_point normal.
    const useSandbox = process.env.MERCADO_PAGO_SANDBOX === "true";
    const initPoint = useSandbox
      ? (data.sandbox_init_point ?? data.init_point)
      : data.init_point;

    return { initPoint, preferenceId: data.id };
  } catch (error) {
    console.error("Mercado Pago preference exception", error);
    return null;
  }
}
