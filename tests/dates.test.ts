import { describe, expect, it } from "vitest";
import {
  STORE_TZ,
  buildSlots,
  formatStoreDate,
  formatStoreDateTime,
  formatStoreTime,
  isFuture,
  nextDays,
} from "@/lib/dates";

describe("constantes", () => {
  it("usa la zona horaria de Buenos Aires (GMT-3)", () => {
    expect(STORE_TZ).toBe("America/Argentina/Buenos_Aires");
  });
});

describe("buildSlots", () => {
  it("genera franjas consecutivas dentro del horario laboral", () => {
    const slots = buildSlots("2030-01-02", 60);
    expect(slots).toHaveLength(9);
    expect(slots[0].label).toBe("09:00");
    expect(slots[slots.length - 1].label).toBe("17:00");
  });

  it("convierte las franjas a UTC respetando GMT-3", () => {
    const [first] = buildSlots("2030-01-02", 60);
    expect(first.start).toBe("2030-01-02T12:00:00.000Z");
    expect(first.end).toBe("2030-01-02T13:00:00.000Z");
  });

  it("calcula el fin según la duración del servicio", () => {
    const slots = buildSlots("2030-01-02", 90);
    const [first] = slots;
    expect(first.end).toBe("2030-01-02T13:30:00.000Z");
    // 9:00, 10:30, 12:00, 13:30, 15:00, 16:30
    expect(slots).toHaveLength(6);
  });

  it("nunca genera una franja más corta que 15 minutos", () => {
    const slots = buildSlots("2030-01-02", 1);
    expect(slots[1].label).toBe("09:15");
  });

  it("respeta un rango horario personalizado", () => {
    const slots = buildSlots("2030-01-02", 60, 10, 12);
    expect(slots.map((slot) => slot.label)).toEqual(["10:00", "11:00"]);
  });

  it("devuelve vacío si la duración no entra en el rango", () => {
    expect(buildSlots("2030-01-02", 240, 9, 12)).toHaveLength(0);
  });
});

describe("formatStore*", () => {
  const value = "2030-01-02T02:30:00.000Z"; // 23:30 del 1/1 en GMT-3

  it("formatea fecha en GMT-3", () => {
    expect(formatStoreDate(value)).toBe("01/01/2030");
  });

  it("formatea fecha y hora en GMT-3", () => {
    expect(formatStoreDateTime(value)).toBe("01/01/2030 23:30");
  });

  it("formatea solo la hora en GMT-3", () => {
    expect(formatStoreTime(value)).toBe("23:30");
  });
});

describe("isFuture", () => {
  it("detecta fechas pasadas y futuras", () => {
    expect(isFuture("2000-01-01T00:00:00.000Z")).toBe(false);
    expect(isFuture("2999-01-01T00:00:00.000Z")).toBe(true);
  });
});

describe("nextDays", () => {
  it("devuelve la cantidad pedida de días con etiqueta", () => {
    const days = nextDays(5);
    expect(days).toHaveLength(5);
    expect(days[0].iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(days[0].label.length).toBeGreaterThan(0);
  });
});
