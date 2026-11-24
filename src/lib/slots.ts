import { buildSlots, isFuture, type Slot } from "@/lib/dates";
import type { Product, Reservation } from "@/lib/types";

export interface AvailableSlot extends Slot {
  available: boolean;
  remaining: number;
}

export function availableSlots(
  product: Product,
  dateISO: string,
  reservations: Reservation[],
): AvailableSlot[] {
  const capacity = Math.max(1, product.capacityPerSlot);
  const slots = buildSlots(dateISO, product.durationMinutes);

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
