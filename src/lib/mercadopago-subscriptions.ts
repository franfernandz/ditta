
import {
  createStoreSubscription,
  getActiveStoreSubscription,
  updateStoreSubscription,
} from "@/lib/data/db";
import type {
  StoreSubscription,
  StoreSubscriptionInterval,
  StoreSubscriptionStatus,
} from "@/lib/types";
import { absoluteUrl } from "@/lib/utils";

const MP_API_URL = "https://api.mercadopago.com";

const PLAN_PRICES: Record<StoreSubscriptionInterval, number> = {
  monthly: 10_000,
  annual: 100_000,
};

interface MercadoPagoSubscriptionResponse {
  id: string;
  status: string;
  init_point?: string;
  date_created?: string;
  next_payment_date?: string | null;
  external_reference?: string;
  payer_email?: string;
}

interface MercadoPagoAuthorizedPaymentResponse {
  id: string | number;
  preapproval_id?: string;
  debit_date?: string;
  status?: string;
  payment?: {
    id?: string | number;
    status?: string;
    status_detail?: string;
    transaction_amount?: number;
  };
}

function getPlatformAccessToken(): string {
  const token = process.env.MP_PLATFORM_ACCESS_TOKEN?.trim();

  if (!token) {
    throw new Error(
      "Falta configurar MP_PLATFORM_ACCESS_TOKEN.",
    );
  }

  return token;
}

async function mpRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getPlatformAccessToken();

  const response = await fetch(`${MP_API_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text();

    console.error("Mercado Pago subscription API error", {
      status: response.status,
      detail,
    });

    throw new Error(
      `Mercado Pago respondió con estado ${response.status}.`,
    );
  }

  return (await response.json()) as T;
}

export function mapMercadoPagoSubscriptionStatus(
  status: string,
): StoreSubscriptionStatus {
  switch (status.toLowerCase()) {
    case "pending":
      return "pending";
    case "authorized":
      return "authorized";
    case "paused":
      return "paused";
    case "cancelled":
    case "canceled":
      return "cancelled";
    case "rejected":
      return "rejected";
    default:
      throw new Error(
        `Estado de suscripción desconocido en Mercado Pago: ${status}`,
      );
  }
}

/**
 * Crea una suscripción pendiente y devuelve el enlace
 * al checkout alojado por Mercado Pago.
 *
 * No activa Premium. Eso se resolverá al confirmar el pago.
 */
export async function createMercadoPagoSubscription(input: {
  storeId: string;
  planInterval: StoreSubscriptionInterval;
  payerEmail: string;
}): Promise<{
  subscription: StoreSubscription;
  initPoint: string;
}> {
  const payerEmail = input.payerEmail.trim().toLowerCase();

  if (!payerEmail || !payerEmail.includes("@")) {
    throw new Error("El email del pagador no es válido.");
  }

  const current = await getActiveStoreSubscription(input.storeId);

  if (current) {
    throw new Error(
      "La tienda ya tiene una suscripción vigente o pendiente.",
    );
  }

  const amountArs = PLAN_PRICES[input.planInterval];

  // Primero creamos el registro local para utilizar su ID
  // como external_reference en Mercado Pago.
  const subscription = await createStoreSubscription({
    storeId: input.storeId,
    planInterval: input.planInterval,
    amountArs,
    status: "pending",
    mpPreapprovalId: null,
    payerEmail,
    startedAt: null,
    nextPaymentDate: null,
    paidThrough: null,
    cancelledAt: null,
  });

  const frequency =
    input.planInterval === "monthly" ? 1 : 12;

  const backUrl = absoluteUrl(
    "/admin?subscription=return",
  );

  const payload = {
    reason:
      input.planInterval === "monthly"
        ? "Suscripción Ditta Premium mensual"
        : "Suscripción Ditta Premium anual",
    external_reference: subscription.id,
    payer_email: payerEmail,
    auto_recurring: {
      frequency,
      frequency_type: "months",
      transaction_amount: amountArs,
      currency_id: "ARS",
    },
    back_url: backUrl,
    status: "pending",
  };

  // Si la comunicación falla, conservamos el registro pending
  // para no arriesgarnos a duplicar una suscripción creada
  // por Mercado Pago cuya respuesta no hayamos recibido.
  const result =
    await mpRequest<MercadoPagoSubscriptionResponse>(
      "/preapproval",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

  if (!result.id || !result.init_point) {
    throw new Error(
      "Mercado Pago no devolvió el ID o el enlace de checkout.",
    );
  }

  const updated = await updateStoreSubscription(
    subscription.id,
    {
      mpPreapprovalId: result.id,
      payerEmail: result.payer_email ?? payerEmail,
      startedAt: result.date_created ?? null,
      nextPaymentDate: result.next_payment_date ?? null,
    },
  );

  return {
    subscription: updated,
    initPoint: result.init_point,
  };
}

/**
 * Consulta el estado real de una suscripción en Mercado Pago.
 */
export async function getMercadoPagoSubscription(
  preapprovalId: string,
): Promise<MercadoPagoSubscriptionResponse> {
  return mpRequest<MercadoPagoSubscriptionResponse>(
    `/preapproval/${encodeURIComponent(preapprovalId)}`,
    { method: "GET" },
  );
}

/**
 * Consulta un cobro recurrente en Mercado Pago.
 * La respuesta permite verificar el pago y relacionarlo
 * con la suscripción correspondiente.
 */
export async function getMercadoPagoAuthorizedPayment(
  authorizedPaymentId: string,
): Promise<MercadoPagoAuthorizedPaymentResponse> {
  const normalizedId = authorizedPaymentId.trim();

  if (!normalizedId) {
    throw new Error("Falta el ID del pago recurrente.");
  }

  return mpRequest<MercadoPagoAuthorizedPaymentResponse>(
    `/authorized_payments/${encodeURIComponent(normalizedId)}`,
    { method: "GET" },
  );
}

/**
 * Pausa los cobros recurrentes.
 * La suspensión inmediata de Premium se resolverá en la capa
 * de negocio que invoque esta función.
 */
export async function pauseMercadoPagoSubscription(
  subscription: StoreSubscription,
): Promise<StoreSubscription> {
  if (!subscription.mpPreapprovalId) {
    throw new Error("La suscripción no tiene ID de Mercado Pago.");
  }

  const result =
    await mpRequest<MercadoPagoSubscriptionResponse>(
      `/preapproval/${encodeURIComponent(subscription.mpPreapprovalId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ status: "paused" }),
      },
    );

  return updateStoreSubscription(subscription.id, {
    status: mapMercadoPagoSubscriptionStatus(result.status),
    nextPaymentDate: result.next_payment_date ?? null,
  });
}

/**
 * Reanuda los cobros recurrentes.
 * No activa Premium por sí sola.
 */
export async function resumeMercadoPagoSubscription(
  subscription: StoreSubscription,
): Promise<StoreSubscription> {
  if (!subscription.mpPreapprovalId) {
    throw new Error("La suscripción no tiene ID de Mercado Pago.");
  }

  const result =
    await mpRequest<MercadoPagoSubscriptionResponse>(
      `/preapproval/${encodeURIComponent(subscription.mpPreapprovalId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ status: "authorized" }),
      },
    );

  return updateStoreSubscription(subscription.id, {
    status: mapMercadoPagoSubscriptionStatus(result.status),
    nextPaymentDate: result.next_payment_date ?? null,
  });
}

/**
 * Cancela la renovación automática.
 * No modifica Store.plan: Premium se conserva hasta
 * el vencimiento del período ya pagado.
 */
export async function cancelMercadoPagoSubscription(
  subscription: StoreSubscription,
): Promise<StoreSubscription> {
  if (!subscription.mpPreapprovalId) {
    throw new Error("La suscripción no tiene ID de Mercado Pago.");
  }

  const result =
    await mpRequest<MercadoPagoSubscriptionResponse>(
      `/preapproval/${encodeURIComponent(subscription.mpPreapprovalId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ status: "cancelled" }),
      },
    );

  return updateStoreSubscription(subscription.id, {
    status: mapMercadoPagoSubscriptionStatus(result.status),
    cancelledAt: new Date().toISOString(),
    nextPaymentDate: result.next_payment_date ?? null,
  });
}
