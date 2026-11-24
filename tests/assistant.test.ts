import { describe, expect, it } from "vitest";
import { parseAssistantCommand } from "@/lib/assistant";
import { makeProduct } from "./helpers";

const products = [
  makeProduct({ id: "prod-1", name: "Taza artesanal", priceCents: 850000 }),
  makeProduct({ id: "prod-2", name: "Cuaderno A5", priceCents: 620000 }),
  makeProduct({
    id: "prod-3",
    name: "Consultoría 1:1",
    type: "service",
    calendarEnabled: true,
    priceCents: 1500000,
  }),
];

describe("parseAssistantCommand", () => {
  it("pide ayuda con entrada vacía", () => {
    const result = parseAssistantCommand("   ", products);
    expect(result.type).toBe("help");
    expect(result.requiresConfirmation).toBe(false);
  });

  it("crea un producto con precio y stock", () => {
    const result = parseAssistantCommand(
      "Crear producto Taza azul precio 8500 stock 12",
      products,
    );

    expect(result.type).toBe("create_product");
    expect(result.requiresConfirmation).toBe(true);
    expect(result.payload).toMatchObject({
      name: "Taza azul",
      type: "product",
      priceCents: 850000,
      stock: 12,
      calendarEnabled: false,
    });
  });

  it("crea un servicio con calendario activo", () => {
    const result = parseAssistantCommand(
      "Crear servicio Consultoría express precio 15000 stock 10",
      products,
    );

    expect(result.type).toBe("create_product");
    expect(result.payload).toMatchObject({
      name: "Consultoría express",
      type: "service",
      calendarEnabled: true,
    });
  });

  it("crea un producto sin precio usando cero por defecto", () => {
    const result = parseAssistantCommand("Agregar producto Lámpara", products);
    expect(result.type).toBe("create_product");
    expect(result.payload).toMatchObject({ name: "Lámpara", priceCents: 0, stock: 0 });
  });

  it("crea un producto con descripción", () => {
    const result = parseAssistantCommand(
      "Crear producto Bowl descripción Bowl de cerámica precio 9000 stock 4",
      products,
    );

    expect(result.type).toBe("create_product");
    expect(result.payload).toMatchObject({
      name: "Bowl",
      description: "Bowl de cerámica",
      priceCents: 900000,
      stock: 4,
    });
  });

  it("acepta la descripción después del precio y el stock", () => {
    const result = parseAssistantCommand(
      "Crear producto Bowl precio 9000 stock 4 descripción Bowl de cerámica",
      products,
    );

    expect(result.payload).toMatchObject({
      name: "Bowl",
      description: "Bowl de cerámica",
    });
  });

  it("actualiza el precio de un producto existente", () => {
    const result = parseAssistantCommand(
      "Cambiar precio de Taza artesanal a 9200",
      products,
    );

    expect(result.type).toBe("update_price");
    expect(result.payload).toEqual({ productId: "prod-1", priceCents: 920000 });
  });

  it("encuentra productos ignorando acentos y mayúsculas", () => {
    const result = parseAssistantCommand(
      "Cambiar stock de consultoria a 40",
      products,
    );

    expect(result.type).toBe("update_stock");
    expect(result.payload).toEqual({ productId: "prod-3", stock: 40 });
  });

  it("actualiza la descripción de un producto existente", () => {
    const result = parseAssistantCommand(
      "Cambiar descripción de Taza artesanal a Taza de cerámica esmaltada",
      products,
    );

    expect(result.type).toBe("update_description");
    expect(result.requiresConfirmation).toBe(true);
    expect(result.payload).toEqual({
      productId: "prod-1",
      description: "Taza de cerámica esmaltada",
    });
  });

  it("actualiza descripciones ignorando acentos y mayúsculas", () => {
    const result = parseAssistantCommand(
      "Editar la descripción de consultoria a Sesión de 60 minutos",
      products,
    );

    expect(result.type).toBe("update_description");
    expect(result.payload).toEqual({
      productId: "prod-3",
      description: "Sesión de 60 minutos",
    });
  });

  it("avisa cuando el producto no existe", () => {
    const result = parseAssistantCommand(
      "Cambiar precio de Inexistente a 1000",
      products,
    );

    expect(result.type).toBe("unknown");
    expect(result.message).toContain("Inexistente");
  });

  it("aplica un tema válido", () => {
    const result = parseAssistantCommand("Aplicar tema wine", products);
    expect(result.type).toBe("set_theme");
    expect(result.payload).toEqual({ themeId: "wine" });
  });

  it("activa y desactiva el calendario", () => {
    const enable = parseAssistantCommand("Activar calendario de Cuaderno A5", products);
    expect(enable.type).toBe("toggle_calendar");
    expect(enable.payload).toEqual({ productId: "prod-2", calendarEnabled: true });

    const disable = parseAssistantCommand(
      "Desactivar calendario de Consultoría",
      products,
    );
    expect(disable.payload).toEqual({ productId: "prod-3", calendarEnabled: false });
  });

  it("devuelve analítica cuando se piden visitas o ventas", () => {
    expect(parseAssistantCommand("Ver visitas y ventas", products).type).toBe(
      "analytics",
    );
    expect(parseAssistantCommand("Mostrame las métricas", products).type).toBe(
      "analytics",
    );
  });

  it("cae en ayuda ante un pedido no reconocido", () => {
    const result = parseAssistantCommand("Hacé algo mágico", products);
    expect(result.type).toBe("help");
    expect(result.requiresConfirmation).toBe(false);
  });
});
