import type { Product } from "@/lib/types";
import { parsePriceToCents } from "@/lib/currency";
import { isThemeId, THEMES } from "@/lib/themes";

export type AssistantActionType =
  | "create_product"
  | "update_price"
  | "update_stock"
  | "update_description"
  | "set_theme"
  | "toggle_calendar"
  | "analytics"
  | "help"
  | "unknown";

export interface AssistantProposal {
  type: AssistantActionType;
  message: string;
  requiresConfirmation: boolean;
  payload?: Record<string, unknown>;
}

export const assistantExamples = [
  "Crear producto Taza azul precio 8500 stock 12",
  "Crear servicio Consultoría precio 15000 stock 10",
  "Cambiar precio de Taza azul a 9200",
  "Cambiar stock de Cuaderno a 40",
  "Cambiar descripción de Taza azul a Taza de cerámica esmaltada",
  "Activar calendario de Consultoría",
  "Aplicar tema wine",
  "Ver visitas y ventas",
];

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function findProduct(products: Product[], query: string): Product | null {
  const needle = normalize(query);
  if (!needle) return null;

  return (
    products.find((product) => normalize(product.name) === needle) ??
    products.find((product) => normalize(product.name).includes(needle)) ??
    products.find((product) => needle.includes(normalize(product.name))) ??
    null
  );
}

export function parseAssistantCommand(
  text: string,
  products: Product[],
): AssistantProposal {
  const input = text.trim();

  if (!input) {
    return {
      type: "help",
      message: "Contame qué querés hacer. Por ejemplo: " + assistantExamples[0],
      requiresConfirmation: false,
    };
  }

  const analyticsMatch = input.match(
    /visita|venta|analitica|analítica|resumen|metricas|métricas/i,
  );
  if (analyticsMatch) {
    return {
      type: "analytics",
      message:
        "Te muestro el resumen de visitas y ventas en el panel de analítica.",
      requiresConfirmation: false,
    };
  }

  const themeMatch = input.match(
    /tema\s+(original|sunset|nature|marine|lava|wave|luxury|wine|play)/i,
  );
  if (themeMatch) {
    const themeId = themeMatch[1].toLowerCase();
    if (isThemeId(themeId)) {
      return {
        type: "set_theme",
        message: `Voy a aplicar el tema ${THEMES[themeId].name}. ¿Confirmás?`,
        requiresConfirmation: true,
        payload: { themeId },
      };
    }
  }

  const createMatch = input.match(
    /^(?:crear|agregar|añadir|anadir)\s+(producto|servicio)\s+(.+)$/i,
  );
  if (createMatch) {
    const type = createMatch[1].toLowerCase() === "servicio" ? "service" : "product";
    const rest = createMatch[2];

    const priceMatch = rest.match(/precio\s+\$?\s*([\d.,]+)/i);
    const stockMatch = rest.match(/stock\s+(\d+)/i);
    const descriptionMatch = rest.match(
      /descripci[oó]n\s+(.+?)(?=\s+(?:precio|stock)\b|$)/i,
    );
    const name = rest
      .replace(/precio\s+\$?\s*[\d.,]+/i, "")
      .replace(/stock\s+\d+/i, "")
      .replace(/descripci[oó]n\s+(.+?)(?=\s+(?:precio|stock)\b|$)/i, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!name) {
      return {
        type: "help",
        message:
          "Necesito un nombre. Ejemplo: Crear producto Taza azul precio 8500 stock 12",
        requiresConfirmation: false,
      };
    }

    const priceCents = priceMatch ? parsePriceToCents(priceMatch[1]) : 0;
    const stock = stockMatch ? Number.parseInt(stockMatch[1], 10) : 0;
    const description = descriptionMatch?.[1]?.trim() ?? "";

    return {
      type: "create_product",
      message: `Voy a crear ${type === "service" ? "el servicio" : "el producto"} "${name}" a ${priceCents > 0 ? `$${(priceCents / 100).toLocaleString("es-AR")}` : "definir precio"} con stock ${stock}. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: {
        name,
        type,
        priceCents,
        stock,
        description,
        calendarEnabled: type === "service",
      },
    };
  }

  const priceMatch = input.match(
    /precio\s+(?:de\s+)?(.+?)\s+(?:a|en)\s+\$?\s*([\d.,]+)/i,
  );
  if (priceMatch) {
    const product = findProduct(products, priceMatch[1]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un producto llamado "${priceMatch[1].trim()}".`,
        requiresConfirmation: false,
      };
    }

    const priceCents = parsePriceToCents(priceMatch[2]);
    return {
      type: "update_price",
      message: `Voy a cambiar el precio de "${product.name}" a $${(priceCents / 100).toLocaleString("es-AR")}. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id, priceCents },
    };
  }

  const stockMatch = input.match(
    /stock\s+(?:de\s+)?(.+?)\s+(?:a|en)\s+(\d+)/i,
  );
  if (stockMatch) {
    const product = findProduct(products, stockMatch[1]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un producto llamado "${stockMatch[1].trim()}".`,
        requiresConfirmation: false,
      };
    }

    const stock = Number.parseInt(stockMatch[2], 10);
    return {
      type: "update_stock",
      message: `Voy a cambiar el stock de "${product.name}" a ${stock}. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id, stock },
    };
  }

  const descriptionMatch = input.match(
    /^(?:cambiar|editar|actualizar|modificar)\s+(?:la\s+)?descripci[oó]n\s+(?:de\s+)?(.+?)\s+(?:a|por)\s+(.+)$/i,
  );
  if (descriptionMatch) {
    const product = findProduct(products, descriptionMatch[1]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un producto llamado "${descriptionMatch[1].trim()}".`,
        requiresConfirmation: false,
      };
    }

    const description = descriptionMatch[2].trim();
    return {
      type: "update_description",
      message: `Voy a cambiar la descripción de "${product.name}" a "${description}". ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id, description },
    };
  }

  const calendarMatch = input.match(
    /(activar|desactivar)\s+(?:el\s+)?calendario\s+(?:de\s+)?(.+)/i,
  );
  if (calendarMatch) {
    const product = findProduct(products, calendarMatch[2]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un producto llamado "${calendarMatch[2].trim()}".`,
        requiresConfirmation: false,
      };
    }

    const enabled = calendarMatch[1].toLowerCase() === "activar";
    return {
      type: "toggle_calendar",
      message: `Voy a ${enabled ? "activar" : "desactivar"} el calendario de "${product.name}". ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id, calendarEnabled: enabled },
    };
  }

  return {
    type: "help",
    message:
      "No entendí el pedido. Probá con: " +
      assistantExamples.slice(0, 3).join(" · "),
    requiresConfirmation: false,
  };
}
