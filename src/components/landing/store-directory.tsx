"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin, Search, Store, X } from "lucide-react";
import { resolveStoreCoordinates } from "@/lib/locations";
import {
  ALL_OPTION,
  filterStores,
  hasLocationFilter,
  listCategories,
  listNeighborhoods,
  listProvinces,
  queryMatchesLocation,
  type StoreDirectoryItem,
} from "@/lib/store-directory";

const StoreMap = dynamic(
  () => import("./store-map").then((module) => module.StoreMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-100 text-sm text-neutral-500">
        Cargando mapa…
      </div>
    ),
  },
);

export function StoreDirectory({ items }: { items: StoreDirectoryItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL_OPTION);
  const [province, setProvince] = useState(ALL_OPTION);
  const [neighborhood, setNeighborhood] = useState(ALL_OPTION);

  const categories = useMemo(() => listCategories(items), [items]);
  const provinces = useMemo(() => listProvinces(items), [items]);
  const neighborhoods = useMemo(
    () => listNeighborhoods(items, province),
    [items, province],
  );

  const filtered = useMemo(
    () =>
      filterStores(items, {
        query,
        category,
        province,
        neighborhood,
      }),
    [items, query, category, province, neighborhood],
  );

  const mapStores = useMemo(() => {
    return filtered.flatMap((item) => {
      const coordinates = resolveStoreCoordinates(item);
      if (!coordinates) return [];
      return [
        {
          id: item.id,
          name: item.name,
          slug: item.slug,
          category: item.category,
          neighborhood: item.neighborhood,
          province: item.province,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        },
      ];
    });
  }, [filtered]);

  const showMap =
    (hasLocationFilter({ province, neighborhood }) ||
      queryMatchesLocation(filtered, query)) &&
    mapStores.length > 0;

  function clearFilters() {
    setQuery("");
    setCategory(ALL_OPTION);
    setProvince(ALL_OPTION);
    setNeighborhood(ALL_OPTION);
  }

  const hasFilters =
    query.trim() !== "" ||
    category !== ALL_OPTION ||
    province !== ALL_OPTION ||
    neighborhood !== ALL_OPTION;

  return (
    <section id="buscar" className="container-page scroll-mt-24 py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Directorio
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Encontrá tiendas cerca tuyo
          </h2>
          <p className="mt-2 max-w-2xl text-neutral-600">
            Buscá por nombre, categoría, producto, barrio o provincia. Si elegís
            una zona, te mostramos los locales en el mapa.
          </p>
        </div>
        <p className="text-sm text-neutral-500">
          {filtered.length} {filtered.length === 1 ? "tienda" : "tiendas"}
        </p>
      </div>

      <div className="mt-6 rounded-3xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <label className="relative block">
            <span className="sr-only">Buscar tiendas</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="input pl-9"
              placeholder="Nombre, producto, categoría…"
            />
          </label>

          <select
            aria-label="Filtrar por categoría"
            className="input"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value={ALL_OPTION}>Todas las categorías</option>
            {categories.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por provincia"
            className="input"
            value={province}
            onChange={(event) => {
              setProvince(event.target.value);
              setNeighborhood(ALL_OPTION);
            }}
          >
            <option value={ALL_OPTION}>Todas las provincias</option>
            {provinces.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por barrio"
            className="input"
            value={neighborhood}
            onChange={(event) => setNeighborhood(event.target.value)}
          >
            <option value={ALL_OPTION}>Todos los barrios</option>
            {neighborhoods.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {hasFilters ? (
          <button
            type="button"
            onClick={clearFilters}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-neutral-600 underline hover:text-neutral-900"
          >
            <X className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        ) : null}
      </div>

      {showMap ? (
        <div className="mt-6 overflow-hidden rounded-3xl border border-neutral-200 bg-white p-3 shadow-sm">
          <div className="mb-3 flex items-center gap-2 px-1 text-sm text-neutral-600">
            <MapPin className="h-4 w-4" />
            <span>
              {neighborhood !== ALL_OPTION
                ? `${neighborhood}${
                    province === ALL_OPTION ? "" : `, ${province}`
                  }`
                : province !== ALL_OPTION
                  ? province
                  : `Resultados para “${query.trim()}”`}
            </span>
          </div>
          <StoreMap stores={mapStores} />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center">
          <Store className="mx-auto h-8 w-8 text-neutral-400" />
          <p className="mt-3 font-medium">No encontramos tiendas con esos filtros.</p>
          <p className="mt-1 text-sm text-neutral-600">
            Probá con otra categoría, producto o zona.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Link
              key={item.id}
              href={`/${item.slug}`}
              className="group card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                {item.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.photoUrl}
                    alt=""
                    className="h-12 w-12 rounded-2xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-900 text-sm font-semibold text-white">
                    {item.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold group-hover:underline">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {item.category}
                  </p>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-sm text-neutral-600">
                {item.profile}
              </p>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500">
                <MapPin className="h-3.5 w-3.5" />
                {[item.neighborhood, item.province].filter(Boolean).join(", ") ||
                  item.address}
              </p>

              {item.products.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.products.slice(0, 3).map((product) => (
                    <span
                      key={product}
                      className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600"
                    >
                      {product}
                    </span>
                  ))}
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      )}

      {!showMap && filtered.length > 0 ? (
        <p className="mt-4 text-sm text-neutral-500">
          Elegí una provincia o un barrio para ver las tiendas en el mapa.
        </p>
      ) : null}
    </section>
  );
}
