import { formatInTimeZone } from "date-fns-tz";
import { buildSlots, isFuture, STORE_TZ, type Slot } from "@/lib/dates";
import { blocksForDate, isSlotWithinAvailability } from "@/lib/availability";
import { isArgentineHoliday } from "@/lib/holidays";
import type { Product, Reservation } from "@/lib/types";

export interface AvailableSlot extends Slot {
  available: boolean;
  remaining: number;
}

export interface SlotOptions {
  reserveOnHolidays?: boolean;
}

export function isReservationDayBlocked(
  dateISO: string,
  options: SlotOptions = {},
): boolean {
  return options.reserveOnHolidays === false && isArgentineHoliday(dateISO);
}

export function availableSlots(
  product: Product,
  dateISO: string,
  reservations: Reservation[],
  options: SlotOptions = {},
): AvailableSlot[] {
  if (isReservationDayBlocked(dateISO, options)) return [];

  const capacity = Math.max(1, product.capacityPerSlot);
  const blocks = blocksForDate(product.availability, dateISO);
  const slots = buildSlots(dateISO, product.durationMinutes, blocks);

  return slots.map((slot) => {
    const taken = reservations.filter(
      (reservation) =>
        reservation.productId === product.id &&
        reservation.slotStart === slot.start &&
        (reservation.status === "selected" ||
          reservation.status === "confirmed"),
    ).length;

    const remaining = Math.max(0, capacity - taken);
    return {
      ...slot,
      remaining,
      available: remaining > 0 && isFuture(slot.start),
    };
  });
}

/**
 * Revalida un turno elegido antes de crear el pedido: debe pertenecer a una
 * franja habilitada y, si la tienda no reserva en feriados, no puede caer en uno.
 */
export function isValidReservationSlot(
  product: Product,
  slotStart: string,
  options: SlotOptions = {},
): boolean {
  const dateISO = formatInTimeZone(new Date(slotStart), STORE_TZ, "yyyy-MM-dd");

  if (isReservationDayBlocked(dateISO, options)) return false;

  return isSlotWithinAvailability(
    product.availability,
    dateISO,
    product.durationMinutes,
    slotStart,
  );
}
