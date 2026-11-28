import { describe, expect, it } from "vitest";
import { argentineHolidays, isArgentineHoliday } from "@/lib/holidays";

describe("feriados argentinos", () => {
  it("reconoce feriados fijos", () => {
    expect(isArgentineHoliday("2026-01-01")).toBe(true);
    expect(isArgentineHoliday("2026-03-24")).toBe(true);
    expect(isArgentineHoliday("2026-05-25")).toBe(true);
    expect(isArgentineHoliday("2026-12-25")).toBe(true);
  });

  it("calcula Carnaval y Viernes Santo a partir de Pascua", () => {
    // Pascua 2026: 5 de abril.
    expect(isArgentineHoliday("2026-02-16")).toBe(true); // lunes de Carnaval
    expect(isArgentineHoliday("2026-02-17")).toBe(true); // martes de Carnaval
    expect(isArgentineHoliday("2026-04-03")).toBe(true); // Viernes Santo
  });

  it("no marca fechas comunes", () => {
    expect(isArgentineHoliday("2026-02-18")).toBe(false);
    expect(isArgentineHoliday("2026-04-04")).toBe(false);
    expect(isArgentineHoliday("2026-11-27")).toBe(false);
  });

  it("devuelve el conjunto completo por año", () => {
    const holidays = argentineHolidays(2026);
    expect(holidays.size).toBe(15);
    expect(holidays.has("2026-07-09")).toBe(true);
    expect(holidays.has("2026-12-08")).toBe(true);
  });
});
