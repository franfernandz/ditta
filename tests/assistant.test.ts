import { describe, expect, it } from "vitest";
import { parseAssistantCommand } from "@/lib/assistant";
import { availabilityFrom } from "@/lib/availability";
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
    expect(result.suggestions?.length).toBeGreaterThan(0);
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

  it("pide los datos faltantes en lugar de inventar precio o stock", () => {
    const result = parseAssistantCommand("Agregar producto Lámpara", products);
    expect(result.type).toBe("help");
    expect(result.requiresConfirmation).toBe(false);
    expect(result.message).toContain("precio y stock");
    expect(result.suggestions?.length).toBeGreaterThan(0);
  });

  it("pide el stock si solo se indicó el precio", () => {
    const result = parseAssistantCommand(
      "Crear producto Lámpara precio 5000",
      products,
    );
    expect(result.type).toBe("help");
    expect(result.message).toContain("stock");
    expect(result.suggestions?.[0]).toContain("stock");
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

  it("archiva un producto y permite deshacerlo desde el apply", () => {
    const result = parseAssistantCommand("Dar de baja Cuaderno A5", products);

    expect(result.type).toBe("delete_product");
    expect(result.requiresConfirmation).toBe(true);
    expect(result.payload).toEqual({ productId: "prod-2" });
    expect(result.message).toContain("conserva");
  });

  it("avisa cuando el producto ya está archivado", () => {
    const archived = [
      ...products,
      makeProduct({ id: "prod-4", name: "Viejo", status: "archived" }),
    ];
    const result = parseAssistantCommand("Archivar Viejo", archived);

    expect(result.type).toBe("help");
    expect(result.message).toContain("ya está archivado");
  });

  it("interpreta la disponibilidad semanal de un servicio", () => {
    const result = parseAssistantCommand(
      "Lunes a viernes mañana y tarde para Consultoría",
      products,
    );

    expect(result.type).toBe("set_availability");
    expect(result.requiresConfirmation).toBe(true);
    expect(result.payload).toEqual({
      productId: "prod-3",
      availability: availabilityFrom(
        ["monday", "tuesday", "wednesday", "thursday", "friday"],
        ["morning", "afternoon"],
      ),
    });
  });

  it("interpreta fin de semana y todo el día", () => {
    const result = parseAssistantCommand(
      "Sábados y domingos todo el día para Consultoría",
      products,
    );

    expect(result.type).toBe("set_availability");
    expect(result.payload).toMatchObject({
      productId: "prod-3",
      availability: availabilityFrom(
        ["saturday", "sunday"],
        ["morning", "afternoon", "evening"],
      ),
    });
  });

  it("pide franjas cuando solo se indican días", () => {
    const result = parseAssistantCommand(
      "Lunes y martes para Consultoría",
      products,
    );

    expect(result.type).toBe("help");
    expect(result.message).toContain("franjas");
  });

  it("no aplica disponibilidad semanal a productos sin calendario", () => {
    const result = parseAssistantCommand(
      "Lunes a viernes mañana para Taza artesanal",
      products,
    );

    expect(result.type).toBe("help");
    expect(result.message).toContain("es un producto");
  });

  it("habilita y deshabilita reservas en feriados", () => {
    const disable = parseAssistantCommand("No reservar en feriados", products);
    expect(disable.type).toBe("set_holidays");
    expect(disable.payload).toEqual({ reserveOnHolidays: false });

    const enable = parseAssistantCommand("Reservar en feriados", products);
    expect(enable.type).toBe("set_holidays");
    expect(enable.payload).toEqual({ reserveOnHolidays: true });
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

  it("acepta productos gratis con precio $0", () => {
    const freeWord = parseAssistantCommand(
      "Crear producto Muestra gratis stock 5",
      products,
    );
    expect(freeWord.type).toBe("create_product");
    expect(freeWord.payload).toMatchObject({
      name: "Muestra",
      priceCents: 0,
      stock: 5,
    });

    const zero = parseAssistantCommand(
      "Crear servicio Clase abierta precio 0 stock 20",
      products,
    );
    expect(zero.type).toBe("create_product");
    expect(zero.payload).toMatchObject({ priceCents: 0, stock: 20 });
  });
});

const coupons = [
  {
    id: "coupon-1",
    storeId: "store-1",
    code: "BIENVENIDA",
    discountType: "percent" as const,
    discountValue: 15,
    scope: "store" as const,
    productIds: [],
    expiresAt: null,
    maxUses: 100,
    usedCount: 0,
    active: true,
    createdAt: "2026-11-01T12:00:00.000Z",
    updatedAt: "2026-11-01T12:00:00.000Z",
  },
];

describe("parseAssistantCommand con cupones", () => {
  it("crea un cupón porcentual para toda la tienda", () => {
    const result = parseAssistantCommand(
      "Crear cupón BIENVENIDA 15% toda la tienda hasta 100 usos",
      products,
      coupons,
    );

    expect(result.type).toBe("create_coupon");
    expect(result.requiresConfirmation).toBe(true);
    expect(result.payload).toMatchObject({
      code: "BIENVENIDA",
      discountType: "percent",
      discountValue: 15,
      scope: "store",
      productIds: [],
      maxUses: 100,
    });
    expect(result.message).toContain("15%");
  });

  it("crea un cupón de uso único", () => {
    const result = parseAssistantCommand(
      "Crear cupón LANZAMIENTO 10% toda la tienda de un solo uso",
      products,
      coupons,
    );

    expect(result.type).toBe("create_coupon");
    expect(result.payload).toMatchObject({
      code: "LANZAMIENTO",
      discountType: "percent",
      discountValue: 10,
      scope: "store",
      maxUses: 1,
    });
    expect(result.message).toContain("Un solo uso");
  });

  it("crea un cupón fijo para ítems específicos con vencimiento", () => {
    const result = parseAssistantCommand(
      "Crear cupón OTOÑO descuento 2000 para Taza artesanal vence el 31/12/2026",
      products,
      coupons,
    );

    expect(result.type).toBe("create_coupon");
    expect(result.payload).toMatchObject({
      code: "OTONO",
      discountType: "fixed",
      discountValue: 200000,
      scope: "items",
      productIds: ["prod-1"],
    });
    expect(result.payload?.expiresAt).toBe("2027-01-01T02:59:59.000Z");
  });

  it("pide código y descuento si faltan", () => {
    const result = parseAssistantCommand("Crear cupón 15% toda la tienda", products);
    expect(result.type).toBe("help");
    expect(result.message).toContain("código");
  });

  it("desactiva, reactiva y lista cupones", () => {
    const disable = parseAssistantCommand(
      "Desactivar cupón BIENVENIDA",
      products,
      coupons,
    );
    expect(disable.type).toBe("delete_coupon");
    expect(disable.payload).toEqual({ couponId: "coupon-1" });

    const inactive = [{ ...coupons[0], active: false }];
    const restore = parseAssistantCommand(
      "Reactivar cupón BIENVENIDA",
      products,
      inactive,
    );
    expect(restore.type).toBe("restore_coupon");
    expect(restore.payload).toEqual({ couponId: "coupon-1" });

    const list = parseAssistantCommand("Ver cupones", products, coupons);
    expect(list.type).toBe("list_coupons");
  });

  it("avisa cuando el cupón no existe", () => {
    const result = parseAssistantCommand(
      "Desactivar cupón INEXISTENTE",
      products,
      coupons,
    );
    expect(result.type).toBe("unknown");
    expect(result.message).toContain("INEXISTENTE");
  });
});
