import { parsePriceToCents } from "@/lib/currency";

export interface QuickProductInput {
  name: string;
  priceCents: number;
  stock: number;
}

export const QUICK_PRODUCTS_LIMIT = 3;
export const QUICK_PRODUCTS_HELP =
  "Hasta 3 ítems, uno por línea con el formato: Nombre | Precio | Stock";

/**
 * Convierte el textarea de "primeros productos" en una lista validada.
 * Formato por línea: `Nombre | Precio | Stock` (precio y stock opcionales).
 */
export function parseQuickProducts(value: string): {
  products: QuickProductInput[];
  errors: string[];
} {
  const errors: string[] = [];
  const products: QuickProductInput[] = [];
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > QUICK_PRODUCTS_LIMIT) {
    errors.push(`Podés cargar hasta ${QUICK_PRODUCTS_LIMIT} productos iniciales.`);
    return { products, errors };
  }

  lines.forEach((line, index) => {
    const parts = line.split("|").map((part) => part.trim());
    const name = parts[0] ?? "";

    if (!name) {
      errors.push(`Línea ${index + 1}: falta el nombre del producto.`);
      return;
    }

    if (name.length > 120) {
      errors.push(`Línea ${index + 1}: el nombre es demasiado largo.`);
      return;
    }

    const priceCents = parts[1] ? parsePriceToCents(parts[1]) : 0;
    const stockValue = parts[2] ? Number.parseInt(parts[2], 10) : 0;
    const stock = Number.isFinite(stockValue) ? Math.max(0, stockValue) : 0;

    products.push({ name, priceCents, stock });
  });

  return { products, errors };
}
