import { describe, expect, it } from "vitest";
import {
  findProvince,
  normalizeLocationText,
  PROVINCES,
  resolveStoreCoordinates,
  STORE_CATEGORIES,
} from "@/lib/locations";

describe("ubicaciones", () => {
  it("incluye las provincias argentinas y CABA", () => {
    expect(PROVINCES).toHaveLength(24);
    expect(PROVINCES.some((province) => province.name === "CABA")).toBe(true);
    expect(PROVINCES.some((province) => province.name === "Tucumán")).toBe(true);
  });

  it("busca provincias sin distinguir mayúsculas ni acentos", () => {
    expect(findProvince("cordoba")?.name).toBe("Córdoba");
    expect(findProvince("  CÓRDOBA ")?.name).toBe("Córdoba");
    expect(findProvince("Marte")).toBeNull();
  });

  it("normaliza texto para búsquedas", () => {
    expect(normalizeLocationText("  Güemes  ")).toBe("guemes");
    expect(normalizeLocationText("Río Negro")).toBe("rio negro");
  });

  it("usa las coordenadas exactas cuando existen", () => {
    expect(
      resolveStoreCoordinates({
        id: "store-1",
        latitude: -34.6,
        longitude: -58.4,
        province: "CABA",
        neighborhood: "Palermo",
      }),
    ).toEqual({ latitude: -34.6, longitude: -58.4 });
  });

  it("cae al centro de la provincia con un desplazamiento estable", () => {
    const first = resolveStoreCoordinates({
      id: "store-1",
      latitude: null,
      longitude: null,
      province: "Córdoba",
      neighborhood: "Centro",
    });
    const second = resolveStoreCoordinates({
      id: "store-1",
      latitude: null,
      longitude: null,
      province: "Córdoba",
      neighborhood: "Centro",
    });

    expect(first).toEqual(second);
    expect(first?.latitude).toBeCloseTo(-31.42, 0);
    expect(first?.longitude).toBeCloseTo(-64.18, 0);
  });

  it("devuelve null si no hay coordenadas ni provincia conocida", () => {
    expect(
      resolveStoreCoordinates({
        id: "store-1",
        latitude: null,
        longitude: null,
        province: "Desconocida",
        neighborhood: "",
      }),
    ).toBeNull();
  });

  it("expone categorías curadas para el alta de tiendas", () => {
    expect(STORE_CATEGORIES).toContain("Artesanías");
    expect(STORE_CATEGORIES).toContain("Otros");
  });
});
