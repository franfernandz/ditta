import { describe, expect, it } from "vitest";
import {
  STORE_TZ,
  TIME_BLOCK_WINDOWS,
  buildSlots,
  formatStoreDate,
  formatStoreDateTime,
  formatStoreTime,
  isFuture,
  nextDays,
  weekdayOf,
} from "@/lib/dates";

describe("constantes", () => {
  it("usa la zona horaria de Buenos Aires (GMT-3)", () => {
    expect(STORE_TZ).toBe("America/Argentina/Buenos_Aires");
  });

  it("define las ventanas horarias de cada franja", () => {
    expect(TIME_BLOCK_WINDOWS.morning).toMatchObject({
      startMinute: 420,
      endMinute: 720,
    });
    expect(TIME_BLOCK_WINDOWS.afternoon).toMatchObject({
      startMinute: 720,
      endMinute: 1140,
    });
    expect(TIME_BLOCK_WINDOWS.evening).toMatchObject({
      startMinute: 1140,
      endMinute: 1440,
    });
  });
});

describe("weekdayOf", () => {
  it("calcula el día de la semana en GMT-3", () => {
    expect(weekdayOf("2030-01-02")).toBe("wednesday");
    expect(weekdayOf("2030-01-05")).toBe("saturday");
    expect(weekdayOf("2030-01-06")).toBe("sunday");
  });
});

describe("buildSlots", () => {
  it("genera franjas de mañana y tarde por defecto", () => {
    const slots = buildSlots("2030-01-02", 60);
    expect(slots).toHaveLength(12);
    expect(slots[0].label).toBe("07:00");
    expect(slots[4].label).toBe("11:00");
    expect(slots[5].label).toBe("12:00");
    expect(slots[slots.length - 1].label).toBe("18:00");
  });

  it("convierte las franjas a UTC respetando GMT-3", () => {
    const [first] = buildSlots("2030-01-02", 60);
    expect(first.start).toBe("2030-01-02T10:00:00.000Z");
    expect(first.end).toBe("2030-01-02T11:00:00.000Z");
  });

  it("calcula el fin según la duración del servicio", () => {
    const slots = buildSlots("2030-01-02", 90);
    const [first] = slots;
    // 07:00, 08:30, 10:00 | 12:00, 13:30, 15:00, 16:30
    expect(first.start).toBe("2030-01-02T10:00:00.000Z");
    expect(first.end).toBe("2030-01-02T11:30:00.000Z");
    expect(slots).toHaveLength(7);
    expect(slots.map((slot) => slot.label)).toEqual([
      "07:00",
      "08:30",
      "10:00",
      "12:00",
      "13:30",
      "15:00",
      "16:30",
    ]);
  });

  it("nunca genera una franja más corta que 15 minutos", () => {
    const slots = buildSlots("2030-01-02", 1);
    expect(slots[1].label).toBe("07:15");
  });

  it("respeta las franjas habilitadas", () => {
    const slots = buildSlots("2030-01-02", 60, ["evening"]);
    expect(slots.map((slot) => slot.label)).toEqual([
      "19:00",
      "20:00",
      "21:00",
      "22:00",
      "23:00",
    ]);
    expect(slots[slots.length - 1].end).toBe("2030-01-03T03:00:00.000Z");
  });

  it("devuelve vacío si la duración no entra en la franja", () => {
    expect(buildSlots("2030-01-02", 360, ["morning"])).toHaveLength(0);
  });

  it("no genera turnos sin franjas habilitadas", () => {
    expect(buildSlots("2030-01-02", 60, [])).toHaveLength(0);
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
