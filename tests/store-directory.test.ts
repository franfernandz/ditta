import { describe, expect, it } from "vitest";
import {
  ALL_OPTION,
  buildDirectoryItem,
  filterStores,
  hasLocationFilter,
  limitDirectoryItems,
  listCategories,
  listNeighborhoods,
  listProvinces,
  parseStoreDirectoryFilters,
  queryMatchesLocation,
} from "@/lib/store-directory";
import { makeProduct, makeStore } from "./helpers";

const demo = buildDirectoryItem(
  makeStore({
    id: "store-demo",
    slug: "demo",
    name: "Ditta Demo",
    category: "Arte y diseño",
    neighborhood: "Palermo",
    province: "CABA",
  }),
  [
    makeProduct({ id: "p1", name: "Taza artesanal" }),
    makeProduct({ id: "p2", name: "Cuaderno A5" }),
  ],
);

const luna = buildDirectoryItem(
  makeStore({
    id: "store-luna",
    slug: "estudio-luna",
    name: "Estudio Luna",
    category: "Cerámica y branding",
    neighborhood: "Centro",
    province: "Santa Fe",
  }),
  [makeProduct({ id: "p3", name: "Vela de soja" })],
);

const items = [demo, luna];

describe("directorio de tiendas", () => {
  it("construye un DTO público sin tokens ni datos sensibles", () => {
    expect(demo).toMatchObject({
      id: "store-demo",
      slug: "demo",
      name: "Ditta Demo",
      category: "Arte y diseño",
      neighborhood: "Palermo",
      province: "CABA",
    });
    expect(demo.products).toEqual(["Taza artesanal", "Cuaderno A5"]);
    expect(demo).not.toHaveProperty("mpAccessToken");
    expect(demo).not.toHaveProperty("instagramToken");
  });

  it("filtra por nombre, categoría, producto, barrio y provincia", () => {
    expect(filterStores(items, { query: "luna" })).toEqual([luna]);
    expect(filterStores(items, { query: "taza" })).toEqual([demo]);
    expect(filterStores(items, { query: "cerámica" })).toEqual([luna]);
    expect(filterStores(items, { category: "Arte y diseño" })).toEqual([demo]);
    expect(filterStores(items, { neighborhood: "palermo" })).toEqual([demo]);
    expect(filterStores(items, { province: "Santa Fe" })).toEqual([luna]);
  });

  it("aplica cada criterio de forma individual sin exigir los demás", () => {
    const noFilter = {
      query: "",
      category: ALL_OPTION,
      province: ALL_OPTION,
      neighborhood: ALL_OPTION,
    };

    expect(filterStores(items, noFilter)).toEqual(items);
    expect(filterStores(items, { ...noFilter, category: "Cerámica y branding" })).toEqual([
      luna,
    ]);
    expect(filterStores(items, { ...noFilter, province: "CABA" })).toEqual([
      demo,
    ]);
    expect(filterStores(items, { ...noFilter, neighborhood: "Centro" })).toEqual([
      luna,
    ]);
    expect(filterStores(items, { ...noFilter, query: "cuaderno" })).toEqual([
      demo,
    ]);
  });

  it("combina filtros y devuelve vacío cuando no hay coincidencias", () => {
    expect(
      filterStores(items, { province: "CABA", category: "Cerámica" }),
    ).toEqual([]);
    expect(filterStores(items, { query: "inexistente" })).toEqual([]);
  });

  it("lista categorías, provincias y barrios ordenados", () => {
    expect(listCategories(items)).toEqual([
      "Arte y diseño",
      "Cerámica y branding",
    ]);
    expect(listProvinces(items)).toEqual(["CABA", "Santa Fe"]);
    expect(listNeighborhoods(items)).toEqual(["Centro", "Palermo"]);
    expect(listNeighborhoods(items, ALL_OPTION)).toEqual(["Centro", "Palermo"]);
    expect(listNeighborhoods(items, "CABA")).toEqual(["Palermo"]);
  });

  it("detecta si hay un filtro de ubicación activo", () => {
    expect(hasLocationFilter({})).toBe(false);
    expect(hasLocationFilter({ province: ALL_OPTION })).toBe(false);
    expect(hasLocationFilter({ province: "CABA" })).toBe(true);
    expect(hasLocationFilter({ neighborhood: "Palermo" })).toBe(true);
  });

  it("detecta búsquedas libres por barrio o provincia", () => {
    expect(queryMatchesLocation(items, "palermo")).toBe(true);
    expect(queryMatchesLocation(items, "santa fe")).toBe(true);
    expect(queryMatchesLocation(items, "cerámica")).toBe(false);
    expect(queryMatchesLocation(items, "ta")).toBe(false);
  });

  it("recorta la cantidad de tarjetas visibles", () => {
    expect(limitDirectoryItems(items, 1)).toEqual([demo]);
    expect(limitDirectoryItems(items, 6)).toEqual(items);
    expect(limitDirectoryItems(items)).toEqual(items);
    expect(limitDirectoryItems(items, 0)).toEqual(items);
  });

  it("lee los filtros desde los parámetros de la URL", () => {
    expect(
      parseStoreDirectoryFilters({
        q: " luna ",
        categoria: "Arte y diseño",
        provincia: "CABA",
        barrio: "Palermo",
      }),
    ).toEqual({
      query: "luna",
      category: "Arte y diseño",
      province: "CABA",
      neighborhood: "Palermo",
    });

    expect(
      parseStoreDirectoryFilters({
        q: ["taza", "cuaderno"],
        categoria: "   ",
      }),
    ).toEqual({ query: "taza" });

    expect(parseStoreDirectoryFilters({})).toEqual({});
  });
});
