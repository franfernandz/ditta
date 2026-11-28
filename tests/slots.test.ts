import { describe, expect, it } from "vitest";
import { availableSlots, isValidReservationSlot } from "@/lib/slots";
import {
  availabilityFrom,
  defaultAvailability,
  normalizeAvailability,
} from "@/lib/availability";
import { makeProduct, makeReservation } from "./helpers";

const DATE = "2030-01-02";
const HOLIDAY = "2030-05-25";

describe("availableSlots", () => {
  it("marca todas las franjas como disponibles sin reservas", () => {
    const slots = availableSlots(makeProduct({ type: "service" }), DATE, []);
    expect(slots).toHaveLength(12);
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
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => slot.available === false)).toBe(true);
  });

  it("no ofrece turnos en días deshabilitados", () => {
    const product = makeProduct({
      type: "service",
      // 2030-01-02 es miércoles.
      availability: availabilityFrom(["monday"], ["morning"]),
    });
    expect(availableSlots(product, DATE, [])).toEqual([]);
  });

  it("bloquea feriados solo si la tienda no reserva en feriados", () => {
    const product = makeProduct({ type: "service" });

    expect(availableSlots(product, HOLIDAY, [])).toHaveLength(12);
    expect(
      availableSlots(product, HOLIDAY, [], { reserveOnHolidays: false }),
    ).toEqual([]);
    expect(
      availableSlots(product, HOLIDAY, [], { reserveOnHolidays: true }),
    ).toHaveLength(12);
  });
});

describe("isValidReservationSlot", () => {
  it("acepta un turno dentro de una franja habilitada", () => {
    const product = makeProduct({ type: "service" });
    expect(
      isValidReservationSlot(product, "2030-01-02T12:00:00.000Z"),
    ).toBe(true);
  });

  it("rechaza turnos fuera de las ventanas horarias", () => {
    const product = makeProduct({ type: "service" });
    expect(
      isValidReservationSlot(product, "2030-01-02T03:00:00.000Z"),
    ).toBe(false);
    expect(
      isValidReservationSlot(product, "2030-01-02T13:15:00.000Z"),
    ).toBe(false);
  });

  it("rechaza turnos en un día deshabilitado", () => {
    const product = makeProduct({
      type: "service",
      availability: availabilityFrom(["monday"], ["morning"]),
    });
    expect(
      isValidReservationSlot(product, "2030-01-02T12:00:00.000Z"),
    ).toBe(false);
  });

  it("rechaza feriados según la configuración de la tienda", () => {
    const product = makeProduct({ type: "service" });
    expect(
      isValidReservationSlot(product, "2030-05-25T13:00:00.000Z"),
    ).toBe(true);
    expect(
      isValidReservationSlot(product, "2030-05-25T13:00:00.000Z", {
        reserveOnHolidays: false,
      }),
    ).toBe(false);
  });
});

describe("normalizeAvailability", () => {
  it("usa el default cuando falta el valor", () => {
    expect(normalizeAvailability(undefined)).toEqual(defaultAvailability());
    expect(normalizeAvailability(null)).toEqual(defaultAvailability());
  });

  it("descarta días y franjas inválidas", () => {
    expect(
      normalizeAvailability({
        monday: ["morning", "inventada"],
        tuesday: "tarde",
        wednesday: [],
      }),
    ).toEqual({ monday: ["morning"] });
  });

  it("conserva un objeto vacío como sin días habilitados", () => {
    expect(normalizeAvailability({})).toEqual({});
  });
});
