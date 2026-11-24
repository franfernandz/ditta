import { describe, expect, it } from "vitest";
import { availableSlots } from "@/lib/slots";
import { makeProduct, makeReservation } from "./helpers";

const DATE = "2030-01-02";

describe("availableSlots", () => {
  it("marca todas las franjas como disponibles sin reservas", () => {
    const slots = availableSlots(makeProduct({ type: "service" }), DATE, []);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => slot.available)).toBe(true);
    expect(slots[0].remaining).toBe(1);
  });

  it("ocupa la franja cuando se alcanzó la capacidad", () => {
    const product = makeProduct({ id: "prod-1", capacityPerSlot: 1 });
    const reservations = [
      makeReservation({ productId: "prod-1", slotStart: "2030-01-02T12:00:00.000Z" }),
    ];

    const slots = availableSlots(product, DATE, reservations);
    const slot = slots.find((item) => item.start === "2030-01-02T12:00:00.000Z");

    expect(slot?.remaining).toBe(0);
    expect(slot?.available).toBe(false);
  });

  it("descuenta lugares en servicios con capacidad grupal", () => {
    const product = makeProduct({ id: "prod-1", capacityPerSlot: 4 });
    const reservations = [
      makeReservation({ productId: "prod-1", slotStart: "2030-01-02T12:00:00.000Z" }),
    ];

    const slots = availableSlots(product, DATE, reservations);
    const slot = slots.find((item) => item.start === "2030-01-02T12:00:00.000Z");

    expect(slot?.remaining).toBe(3);
    expect(slot?.available).toBe(true);
  });

  it("ignora reservas canceladas o vencidas", () => {
    const product = makeProduct({ id: "prod-1", capacityPerSlot: 1 });
    const reservations = [
      makeReservation({
        productId: "prod-1",
        slotStart: "2030-01-02T12:00:00.000Z",
        status: "cancelled",
      }),
      makeReservation({
        id: "res-2",
        productId: "prod-1",
        slotStart: "2030-01-02T12:00:00.000Z",
        status: "expired",
      }),
    ];

    const slots = availableSlots(product, DATE, reservations);
    const slot = slots.find((item) => item.start === "2030-01-02T12:00:00.000Z");

    expect(slot?.remaining).toBe(1);
    expect(slot?.available).toBe(true);
  });

  it("no cuenta reservas de otros productos", () => {
    const product = makeProduct({ id: "prod-1" });
    const reservations = [
      makeReservation({ productId: "otro", slotStart: "2030-01-02T12:00:00.000Z" }),
    ];

    const slots = availableSlots(product, DATE, reservations);
    expect(slots.find((slot) => slot.start === "2030-01-02T12:00:00.000Z")?.remaining).toBe(1);
  });

  it("nunca ofrece franjas pasadas", () => {
    const slots = availableSlots(makeProduct({ type: "service" }), "2000-01-02", []);
    expect(slots.every((slot) => slot.available === false)).toBe(true);
  });
});
