import { randomUUID } from "node:crypto";
import type {
  Coupon,
  OrderItem,
  OrderShipping,
  PaymentMethod,
  Product,
  Reservation,
} from "@/lib/types";
import { evaluateCoupon } from "@/lib/coupons";
import { isValidReservationSlot } from "@/lib/slots";
import type { CheckoutItemInput, ShippingSelection } from "./data/inputs";

/**
 * Reglas puras de armado de un pedido.
 *
 * No conoce Supabase ni el sistema de archivos: recibe los productos, la
 * tienda, el cupón y los turnos ya tomados, y devuelve las entidades listas
 * para persistir. Los adaptadores solo se encargan de leer y escribir.
 */
export interface OrderDraftInput {
  storeId: string;
  reserveOnHolidays: boolean;
  products: Map<string, Product>;
  items: CheckoutItemInput[];
  coupon?: Coupon | null;
  couponCode?: string | null;
  paymentMethod?: PaymentMethod;
  transferAlias?: string | null;
  transferDiscountPercent?: number;
  /** Envío cotizado por el servidor; el costo se suma al total. */
  shipping?: ShippingSelection | null;
  /** Cantidad de turnos tomados por producto+franja. */
  takenBySlot: Map<string, number>;
  now?: string;
}

export interface OrderDraft {
  orderId: string;
  createdAt: string;
  items: OrderItem[];
  reservations: Reservation[];
  subtotalCents: number;
  discountCents: number;
  transferDiscountCents: number;
  transferDiscountPercent: number;
  transferAlias: string | null;
  shipping: OrderShipping | null;
  totalCents: number;
  paymentMethod: PaymentMethod;
  coupon: Coupon | null;
}

export function reservationSlotKey(
  productId: string,
  slotStart: string,
): string {
  return `${productId}\u0000${slotStart}`;
}

export function buildOrderDraft(input: OrderDraftInput): OrderDraft {
  if (input.items.length === 0) throw new Error("El carrito está vacío");

  const orderId = randomUUID();
  const createdAt = input.now ?? new Date().toISOString();
  const orderItems: OrderItem[] = [];
  const reservations: Reservation[] = [];
  let hasPhysicalItems = false;

  for (const item of input.items) {
    const product = input.products.get(item.productId);

    if (!product) throw new Error("Producto no encontrado");
    if (product.status !== "active") {
      throw new Error(`${product.name} no está disponible`);
    }

    const isDigital = product.type === "digital";

    if (isDigital && !product.digitalFilePath) {
      throw new Error(`${product.name} no tiene un archivo disponible`);
    }

    const quantity = isDigital
      ? 1
      : Math.max(1, Math.floor(item.quantity));
    if (!isDigital && product.stock < quantity) {
      throw new Error(`Stock insuficiente para ${product.name}`);
    }

    if (!isDigital) hasPhysicalItems = true;

    let reservationId: string | null = null;
    let slotLabel: string | null = null;

    if (product.type === "service" && product.calendarEnabled) {
      if (!item.slotStart || !item.slotEnd) {
        throw new Error(`Elegí fecha y hora para ${product.name}`);
      }

      if (
        !isValidReservationSlot(product, item.slotStart, {
          reserveOnHolidays: input.reserveOnHolidays,
        })
      ) {
        throw new Error(
          `La franja elegida para ${product.name} no está disponible.`,
        );
      }

      const taken =
        input.takenBySlot.get(
          reservationSlotKey(product.id, item.slotStart),
        ) ?? 0;

      if (taken >= product.capacityPerSlot) {
        throw new Error(`La franja de ${product.name} ya no está disponible`);
      }

      const reservation: Reservation = {
        id: randomUUID(),
        storeId: input.storeId,
        productId: product.id,
        slotStart: item.slotStart,
        slotEnd: item.slotEnd,
        capacity: product.capacityPerSlot,
        status: "selected",
        orderId,
        createdAt,
      };

      reservations.push(reservation);
      reservationId = reservation.id;
      slotLabel = item.slotLabel ?? item.slotStart;
    }

    orderItems.push({
      id: randomUUID(),
      orderId,
      productId: product.id,
      name: product.name,
      quantity,
      unitPriceCents: product.priceCents,
      reservationId,
      slotLabel,
      ...(isDigital
        ? {
            digitalFileName: product.digitalFileName ?? null,
            digitalFilePath: product.digitalFilePath ?? null,
            digitalFileSize: product.digitalFileSize ?? null,
            digitalFileType: product.digitalFileType ?? null,
          }
        : {}),
    });
  }

  const subtotalCents = orderItems.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0,
  );

  const paymentMethod = input.paymentMethod ?? "mercadopago";
  const transferAlias = input.transferAlias?.trim() || null;
  const transferDiscountPercent = Math.min(
    100,
    Math.max(0, Math.floor(input.transferDiscountPercent ?? 0)),
  );

  if (paymentMethod === "transfer" && !transferAlias) {
    throw new Error("La tienda todavía no configuró la transferencia bancaria.");
  }

  let coupon: Coupon | null = input.coupon ?? null;
  let discountCents = 0;

  if (input.couponCode?.trim()) {
    if (!coupon) throw new Error("El cupón no existe.");

    const evaluation = evaluateCoupon(
      coupon,
      orderItems.map((item) => ({
        productId: item.productId,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
      })),
    );

    if (!evaluation.ok) throw new Error(evaluation.message);
    discountCents = evaluation.discountCents;
  }

  const afterCouponCents = Math.max(0, subtotalCents - discountCents);
  const transferDiscountCents =
    paymentMethod === "transfer"
      ? Math.round((afterCouponCents * transferDiscountPercent) / 100)
      : 0;

  let shipping: OrderShipping | null = null;

  // Un carrito solo digital no lleva envío, aunque la tienda tenga MiCorreo.
  if (input.shipping && hasPhysicalItems) {
    if (
      !Number.isInteger(input.shipping.costCents) ||
      input.shipping.costCents < 0
    ) {
      throw new Error("El costo de envío no es válido.");
    }

    shipping = {
      deliveredType: input.shipping.deliveredType,
      productType: input.shipping.productType,
      productName: input.shipping.productName,
      costCents: input.shipping.costCents,
      address: input.shipping.address,
      agencyCode: input.shipping.agencyCode ?? null,
      agencyName: input.shipping.agencyName ?? null,
      reference: null,
      trackingNumber: null,
      importedAt: null,
    };
  }

  const totalCents =
    Math.max(0, afterCouponCents - transferDiscountCents) +
    (shipping?.costCents ?? 0);

  return {
    orderId,
    createdAt,
    items: orderItems,
    reservations,
    subtotalCents,
    discountCents,
    transferDiscountCents,
    transferDiscountPercent:
      paymentMethod === "transfer" ? transferDiscountPercent : 0,
    transferAlias: paymentMethod === "transfer" ? transferAlias : null,
    shipping,
    totalCents,
    paymentMethod,
    coupon,
  };
}
