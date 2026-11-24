import { describe, expect, it } from "vitest";
import {
  QUICK_PRODUCTS_LIMIT,
  parseQuickProducts,
} from "@/lib/product-input";

describe("parseQuickProducts", () => {
  it("devuelve una lista vacía sin contenido", () => {
    expect(parseQuickProducts("")).toEqual({ products: [], errors: [] });
    expect(parseQuickProducts("  \n  ")).toEqual({ products: [], errors: [] });
  });

  it("parsea nombre, precio y stock por línea", () => {
    const result = parseQuickProducts("Taza artesanal | 8.500 | 12\nCuaderno A5 | 6200 | 30");

    expect(result.errors).toEqual([]);
    expect(result.products).toEqual([
      { name: "Taza artesanal", priceCents: 850000, stock: 12 },
      { name: "Cuaderno A5", priceCents: 620000, stock: 30 },
    ]);
  });

  it("usa cero cuando faltan precio o stock", () => {
    expect(parseQuickProducts("Lámpara").products).toEqual([
      { name: "Lámpara", priceCents: 0, stock: 0 },
    ]);
    expect(parseQuickProducts("Lámpara | 4500").products).toEqual([
      { name: "Lámpara", priceCents: 450000, stock: 0 },
    ]);
  });

  it("normaliza stock negativo a cero", () => {
    expect(parseQuickProducts("Lámpara | 4500 | -3").products).toEqual([
      { name: "Lámpara", priceCents: 450000, stock: 0 },
    ]);
  });

  it("ignora líneas en blanco intermedias", () => {
    const result = parseQuickProducts("Taza | 1000 | 1\n\n\nCuaderno | 2000 | 2");
    expect(result.products).toHaveLength(2);
  });

  it("reporta líneas sin nombre", () => {
    const result = parseQuickProducts("Taza | 1000 | 1\n| 2000 | 2");
    expect(result.errors).toEqual(["Línea 2: falta el nombre del producto."]);
  });

  it("limita la cantidad de productos iniciales", () => {
    const lines = Array.from(
      { length: QUICK_PRODUCTS_LIMIT + 1 },
      (_, index) => `Producto ${index + 1} | 1000 | 1`,
    ).join("\n");

    const result = parseQuickProducts(lines);
    expect(result.products).toHaveLength(0);
    expect(result.errors[0]).toContain(String(QUICK_PRODUCTS_LIMIT));
  });
});
