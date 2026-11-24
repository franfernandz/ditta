import { describe, expect, it } from "vitest";
import { centsToInput, formatARS, parsePriceToCents } from "@/lib/currency";

describe("parsePriceToCents", () => {
  it("interpreta formato argentino con miles y decimales", () => {
    expect(parsePriceToCents("8.500,50")).toBe(850050);
    expect(parsePriceToCents("1.234")).toBe(123400);
  });

  it("interpreta precios enteros", () => {
    expect(parsePriceToCents("8500")).toBe(850000);
    expect(parsePriceToCents("$ 15.000")).toBe(1500000);
  });

  it("interpreta números", () => {
    expect(parsePriceToCents(12.5)).toBe(1250);
    expect(parsePriceToCents(0)).toBe(0);
  });

  it("devuelve 0 ante entradas inválidas", () => {
    expect(parsePriceToCents("sin precio")).toBe(0);
    expect(parsePriceToCents("")).toBe(0);
  });
});

describe("centsToInput", () => {
  it("convierte centavos al formato del formulario", () => {
    expect(centsToInput(850050)).toBe("8500,50");
    expect(centsToInput(0)).toBe("0,00");
  });
});

describe("formatARS", () => {
  it("formatea en pesos argentinos sin decimales innecesarios", () => {
    const formatted = formatARS(850000);
    expect(formatted).toContain("8.500");
    expect(formatted).toContain("$");
    expect(formatted).not.toContain(",00");
  });

  it("formatea cero", () => {
    expect(formatARS(0)).toMatch(/0/);
  });
});
