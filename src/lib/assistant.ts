import type { Product } from "@/lib/types";
import { parsePriceToCents } from "@/lib/currency";
import { isThemeId, THEMES } from "@/lib/themes";
import {
  availabilitySummary,
  availabilityFrom,
  parseAvailabilityPhrase,
} from "@/lib/availability";

export type AssistantActionType =
  | "create_product"
  | "update_price"
  | "update_stock"
  | "update_description"
  | "delete_product"
  | "set_availability"
  | "set_holidays"
  | "set_theme"
  | "toggle_calendar"
  | "analytics"
  | "help"
  | "unknown";

export interface AssistantProposal {
  type: AssistantActionType;
  message: string;
  requiresConfirmation: boolean;
  suggestions?: string[];
  payload?: Record<string, unknown>;
}

export const assistantExamples = [
  "Crear producto Taza azul precio 8500 stock 12",
  "Crear servicio Consultoría precio 15000 stock 10",
  "Lunes a viernes mañana y tarde para Consultoría",
  "Dar de baja Cuaderno A5",
  "Cambiar precio de Taza azul a 9200",
  "Aplicar tema wine",
  "Ver visitas y ventas",
];

const WEEKDAY_WORDS =
  /lunes|martes|miercoles|jueves|viernes|sabado|domingo|todos los dias|fin(?:es)? de semana|dias habiles/;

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

function findProductInText(products: Product[], text: string): Product | null {
  const haystack = normalize(text);
  return (
    [...products]
      .sort((a, b) => b.name.length - a.name.length)
      .find((product) => {
        const name = normalize(product.name);
        if (haystack.includes(name)) return true;

        // Permite nombrar "Consultoría" sin el sufijo "1:1" u otro calificador.
        const base = name.replace(/\s+\d.*$/, "").trim();
        return base.length >= 4 && haystack.includes(base);
      }) ?? null
  );
}

function formattingExample(): string {
  return assistantExamples[0];
}

function createProductProposal(input: string): AssistantProposal {
  const createMatch = input.match(
    /^(?:crear|agregar|añadir|anadir)\s+(producto|servicio)\s+(.+)$/i,
  );
  if (!createMatch) {
    return {
      type: "help",
      message: "No entendí el pedido.",
      requiresConfirmation: false,
    };
  }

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
      message: `Necesito un nombre. Ejemplo: ${formattingExample()}`,
      requiresConfirmation: false,
      suggestions: [formattingExample()],
    };
  }

  const missing: string[] = [];
  if (!priceMatch) missing.push("precio");
  if (!stockMatch) missing.push("stock");

  if (missing.length > 0) {
    return {
      type: "help",
      message: `Para crear “${name}” me falta ${missing.join(" y ")}. No voy a inventar valores: pasame ${missing.join(" y ")} y lo preparo.`,
      requiresConfirmation: false,
      suggestions: [
        `Crear ${type === "service" ? "servicio" : "producto"} ${name} precio 8500 stock 10`,
      ],
    };
  }

  const priceCents = parsePriceToCents(priceMatch?.[1] ?? "0");
  const stock = Number.parseInt(stockMatch?.[1] ?? "0", 10);
  const description = descriptionMatch?.[1]?.trim() ?? "";

  return {
    type: "create_product",
    message: `Voy a crear ${type === "service" ? "el servicio" : "el producto"} “${name}” a $${(priceCents / 100).toLocaleString("es-AR")} con stock ${stock}${description ? ` y descripción “${description}”` : ""}. ¿Confirmás?`,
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

function availabilityProposal(
  input: string,
  products: Product[],
): AssistantProposal | null {
  if (!WEEKDAY_WORDS.test(normalize(input))) return null;

  const product = findProductInText(products, input);
  if (!product) {
    return {
      type: "help",
      message:
        "No encontré el servicio al que querés cambiarle la disponibilidad. Nombralo tal como figura en tu catálogo.",
      requiresConfirmation: false,
      suggestions: ["Lunes a viernes mañana y tarde para Consultoría"],
    };
  }

  const remainder = normalize(input).replace(normalize(product.name), " ");
  const parsed = parseAvailabilityPhrase(remainder);

  if (!parsed) {
    return {
      type: "help",
      message:
        "No pude interpretar los días. Probá por ejemplo: “Lunes a viernes mañana y tarde para Consultoría”.",
      requiresConfirmation: false,
      suggestions: ["Lunes a viernes mañana y tarde para Consultoría"],
    };
  }

  if (parsed.blocks.length === 0) {
    return {
      type: "help",
      message:
        "Me faltan las franjas. Podés usar mañana, tarde, noche o todo el día.",
      requiresConfirmation: false,
      suggestions: [
        "Lunes a viernes mañana y tarde para Consultoría",
        "Sábados todo el día para Clase de cerámica",
      ],
    };
  }

  if (product.type !== "service") {
    return {
      type: "help",
      message: `“${product.name}” es un producto, no un servicio. La disponibilidad semanal se configura en servicios con calendario.`,
      requiresConfirmation: false,
    };
  }

  const availability = availabilityFrom(parsed.days, parsed.blocks);

  return {
    type: "set_availability",
    message: `Voy a dejar la disponibilidad de “${product.name}” así: ${availabilitySummary(availability)}. ¿Confirmás?`,
    requiresConfirmation: true,
    payload: { productId: product.id, availability },
  };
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
      suggestions: assistantExamples.slice(0, 3),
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

  const holidaysMatch = input.match(
    /(no\s+)?(?:reservar|tomar reservas|aceptar reservas)\s+(?:en\s+)?feriados/i,
  );
  if (holidaysMatch) {
    const enabled = !holidaysMatch[1];
    return {
      type: "set_holidays",
      message: `Voy a ${enabled ? "habilitar" : "deshabilitar"} las reservas en feriados para toda la tienda. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { reserveOnHolidays: enabled },
    };
  }

  const deleteMatch = input.match(
    /(?:dar de baja|eliminar|archivar|borrar)\s+(?:el\s+|la\s+)?(?:producto|servicio\s+)?(.+)$/i,
  );
  if (deleteMatch) {
    const product = findProduct(products, deleteMatch[1]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un ítem llamado “${deleteMatch[1].trim()}”.`,
        requiresConfirmation: false,
      };
    }

    if (product.status === "archived") {
      return {
        type: "help",
        message: `“${product.name}” ya está archivado y no se muestra en la tienda.`,
        requiresConfirmation: false,
      };
    }

    return {
      type: "delete_product",
      message: `Voy a archivar “${product.name}”. Dejará de mostrarse en el catálogo, pero conserva pedidos, visitas y ventas. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id },
    };
  }

  const availability = availabilityProposal(input, products);
  if (availability) return availability;

  if (/^(?:crear|agregar|añadir|anadir)\s+(producto|servicio)\s+/i.test(input)) {
    return createProductProposal(input);
  }

  const priceMatch = input.match(
    /precio\s+(?:de\s+)?(.+?)\s+(?:a|en)\s+\$?\s*([\d.,]+)/i,
  );
  if (priceMatch) {
    const product = findProduct(products, priceMatch[1]);
    if (!product) {
      return {
        type: "unknown",
        message: `No encontré un producto llamado “${priceMatch[1].trim()}”.`,
        requiresConfirmation: false,
        suggestions: ["Cambiar precio de Taza artesanal a 9200"],
      };
    }

    const priceCents = parsePriceToCents(priceMatch[2]);
    return {
      type: "update_price",
      message: `Voy a cambiar el precio de “${product.name}” de $${(product.priceCents / 100).toLocaleString("es-AR")} a $${(priceCents / 100).toLocaleString("es-AR")}. ¿Confirmás?`,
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
        message: `No encontré un producto llamado “${stockMatch[1].trim()}”.`,
        requiresConfirmation: false,
        suggestions: ["Cambiar stock de Cuaderno A5 a 40"],
      };
    }

    const stock = Number.parseInt(stockMatch[2], 10);
    return {
      type: "update_stock",
      message: `Voy a cambiar el stock de “${product.name}” de ${product.stock} a ${stock}. ¿Confirmás?`,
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
        message: `No encontré un producto llamado “${descriptionMatch[1].trim()}”.`,
        requiresConfirmation: false,
      };
    }

    const description = descriptionMatch[2].trim();
    return {
      type: "update_description",
      message: `Voy a cambiar la descripción de “${product.name}”. Antes: “${product.description || "sin descripción"}”. Después: “${description}”. ¿Confirmás?`,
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
        message: `No encontré un producto llamado “${calendarMatch[2].trim()}”.`,
        requiresConfirmation: false,
      };
    }

    const enabled = calendarMatch[1].toLowerCase() === "activar";
    return {
      type: "toggle_calendar",
      message: `Voy a ${enabled ? "activar" : "desactivar"} el calendario de “${product.name}”. ¿Confirmás?`,
      requiresConfirmation: true,
      payload: { productId: product.id, calendarEnabled: enabled },
    };
  }

  return {
    type: "help",
    message:
      "No entendí el pedido. Probá con alguno de estos ejemplos: " +
      assistantExamples.slice(0, 3).join(" · "),
    requiresConfirmation: false,
    suggestions: assistantExamples.slice(0, 3),
  };
}
