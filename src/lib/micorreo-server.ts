import { getOrder, getStoreById, updateOrderShipping } from "@/lib/data/db";
import {
  MiCorreoError,
  importMiCorreoShipment,
  miCorreoConfigFromStore,
  quoteMiCorreoRates,
} from "@/lib/micorreo";
import {
  buildShippingAddress,
  isMiCorreoConfigured,
  isValidPostalCode,
  normalizePostalCode,
  packageFromStore,
  provinceCodeFor,
  validatePackageDimensions,
  validateShippingAddress,
  type ShippingAddressInput,
  type ShippingQuote,
} from "@/lib/shipping";
import type {
  Order,
  ShippingDeliveryType,
  Store,
} from "@/lib/types";
import type { ShippingSelection } from "@/lib/data/inputs";

/**
 * Orquestación de MiCorreo entre la capa de datos y la API HTTP.
 *
 * Las rutas y páginas llaman a estas funciones; así las credenciales de la
 * tienda nunca salen del servidor y la cotización enviada por el cliente se
 * vuelve a validar antes de crear el pedido.
 */

export function shippingUnits(orderItems: Array<{ quantity: number }>): number {
  return Math.max(
    1,
    orderItems.reduce((sum, item) => sum + item.quantity, 0),
  );
}

function assertConfigured(store: Store): void {
  if (!isMiCorreoConfigured(store)) {
    throw new MiCorreoError(
      "La tienda todavía no configuró Correo Argentino.",
      400,
    );
  }

  const packageError = validatePackageDimensions(packageFromStore(store));
  if (packageError) throw new MiCorreoError(packageError, 400);
}

export interface QuoteShippingInput {
  postalCode?: string;
  province?: string;
  deliveredType: ShippingDeliveryType;
  units: number;
}

/** Cotiza un envío para la tienda. Devuelve las opciones ordenadas por precio. */
export async function quoteShippingForStore(
  store: Store,
  input: QuoteShippingInput,
): Promise<ShippingQuote[]> {
  assertConfigured(store);

  const config = miCorreoConfigFromStore(store);
  if (!config) throw new MiCorreoError("Correo Argentino no está configurado.", 400);

  const postalCode = normalizePostalCode(input.postalCode ?? "");
  if (!isValidPostalCode(postalCode)) {
    throw new MiCorreoError(
      "Ingresá un código postal válido (4 dígitos o CPA).",
      400,
    );
  }

  if (!input.province?.trim() || !provinceCodeFor(input.province)) {
    throw new MiCorreoError("La provincia elegida no es válida.", 400);
  }

  return quoteMiCorreoRates(config, {
    postalCodeDestination: postalCode,
    deliveredType: input.deliveredType,
    units: input.units,
  });
}

export interface RevalidateShippingInput {
  deliveredType?: string;
  productType?: string;
  address?: ShippingAddressInput;
}

/**
 * Vuelve a cotizar en el servidor y devuelve el envío con el costo real de
 * MiCorreo. El cliente nunca define cuánto cuesta el envío: solo elige una de
 * las opciones que cotizó la tienda.
 */
export async function revalidateShipping(
  store: Store,
  input: RevalidateShippingInput,
  units: number,
): Promise<ShippingSelection> {
  assertConfigured(store);

  const deliveredType: ShippingDeliveryType =
    input.deliveredType === "S" ? "S" : "D";
  const addressInput = input.address ?? {};
  const addressError = validateShippingAddress(addressInput, deliveredType);

  if (addressError) throw new MiCorreoError(addressError, 400);

  const quotes = await quoteShippingForStore(store, {
    postalCode: addressInput.postalCode,
    province: addressInput.province,
    deliveredType,
    units,
  });

  if (quotes.length === 0) {
    throw new MiCorreoError(
      "Correo Argentino no devolvió opciones de envío para ese destino.",
      422,
    );
  }

  const selected = input.productType
    ? quotes.find((quote) => quote.productType === input.productType)
    : quotes[0];

  if (!selected) {
    throw new MiCorreoError(
      "La tarifa de envío cambió. Volvé a cotizar para continuar.",
      409,
    );
  }

  const address = buildShippingAddress(addressInput);

  return {
    deliveredType,
    productType: selected.productType,
    productName: selected.productName,
    costCents: selected.costCents,
    address,
    agencyCode: deliveredType === "S" ? (input.address?.agencyCode ?? null) : null,
    agencyName: deliveredType === "S" ? (input.address?.agencyName ?? null) : null,
  };
}

/**
 * Importa el envío de un pedido pagado. Si falla, no revierte el pago: el
 * pedido queda pagado y se puede reintentar desde la página del pedido.
 */
export async function importShipmentForOrder(
  order: Order,
  store: Store,
): Promise<Order> {
  if (!order.shipping || order.shipping.importedAt) return order;
  if (!isMiCorreoConfigured(store)) return order;

  const config = miCorreoConfigFromStore(store);
  if (!config) return order;

  const result = await importMiCorreoShipment(config, order, store);

  return updateOrderShipping(order.id, {
    ...order.shipping,
    reference: result.reference,
    importedAt: result.createdAt ?? new Date().toISOString(),
  });
}

/** Se llama después de confirmar un pago. Nunca lanza: el pago ya está hecho. */
export async function afterOrderPaid(orderId: string): Promise<void> {
  try {
    const order = await getOrder(orderId);
    if (!order || !order.shipping || order.shipping.importedAt) return;

    const store = await getStoreById(order.storeId);
    if (!store) return;

    await importShipmentForOrder(order, store);
  } catch (error) {
    console.error("micorreo import error", error);
  }
}
