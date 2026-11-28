import { describe, expect, it } from "vitest";
import { seedDatabase } from "@/lib/data/seed";

describe("seedDatabase", () => {
  it("incluye la tienda demo y una segunda tienda de ejemplo", () => {
    const db = seedDatabase();
    expect(db.stores.map((store) => store.slug)).toEqual(["demo", "estudio-luna"]);
    expect(db.stores.every((store) => store.status === "active")).toBe(true);
  });

  it("incluye productos y servicios con calendario", () => {
    const db = seedDatabase();
    expect(db.products).toHaveLength(6);
    expect(db.products.some((product) => product.type === "product")).toBe(true);
    expect(
      db.products.some(
        (product) => product.type === "service" && product.calendarEnabled,
      ),
    ).toBe(true);
  });

  it("aplica la disponibilidad y la configuración de feriados por defecto", () => {
    const db = seedDatabase();
    expect(db.stores.every((store) => store.reserveOnHolidays)).toBe(true);
    for (const product of db.products) {
      expect(Object.keys(product.availability)).toHaveLength(7);
      expect(product.availability.monday).toEqual(["morning", "afternoon"]);
    }
  });

  it("incluye usuarios de plataforma y de tienda", () => {
    const db = seedDatabase();
    expect(db.users.some((user) => user.role === "platform")).toBe(true);
    expect(db.users.some((user) => user.role === "store")).toBe(true);
    expect(db.users.every((user) => user.passwordHash.length === 64)).toBe(true);
  });

  it("incluye pedidos y visitas de demostración", () => {
    const db = seedDatabase();
    expect(db.orders.length).toBeGreaterThan(0);
    expect(db.visits.length).toBeGreaterThan(0);
    expect(db.orders.some((order) => order.status === "paid")).toBe(true);
  });

  it("devuelve copias independientes en cada llamada", () => {
    const first = seedDatabase();
    const second = seedDatabase();
    first.products[0].name = "Cambiado";

    expect(second.products[0].name).not.toBe("Cambiado");
  });
});
