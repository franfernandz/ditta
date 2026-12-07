"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, MapPin, Search, Store, X } from "lucide-react";
import { resolveStoreCoordinates } from "@/lib/locations";
import {
  ALL_OPTION,
  filterStores,
  hasLocationFilter,
  limitDirectoryItems,
  listCategories,
  listNeighborhoods,
  listProvinces,
  queryMatchesLocation,
  type StoreDirectoryFilters,
  type StoreDirectoryItem,
} from "@/lib/store-directory";

const StoreMap = dynamic(
  () => import("./store-map").then((module) => module.StoreMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-mint)] text-sm text-[var(--brand-ink-soft)]">
        Cargando mapa…
      </div>
    ),
  },
);

export function StoreDirectory({
  items,
  limit,
  seeAllHref,
  initialFilters,
  kicker = "Directorio",
  title = "Encontrá tiendas cerca tuyo",
  description = "Buscá por nombre, categoría, producto, barrio o provincia. Cada criterio funciona por separado. Si elegís una zona, también te mostramos los locales en el mapa.",
}: {
  items: StoreDirectoryItem[];
  /** Máximo de tarjetas visibles en la landing. */
  limit?: number;
  /** Destino del CTA “Ver todas las Dittas”. */
  seeAllHref?: string;
  initialFilters?: StoreDirectoryFilters;
  kicker?: string;
  title?: string;
  description?: string;
}) {
  const [query, setQuery] = useState(initialFilters?.query ?? "");
  const [category, setCategory] = useState(
    initialFilters?.category ?? ALL_OPTION,
  );
  const [province, setProvince] = useState(
    initialFilters?.province ?? ALL_OPTION,
  );
  const [neighborhood, setNeighborhood] = useState(
    initialFilters?.neighborhood ?? ALL_OPTION,
  );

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

  const visible = useMemo(
    () => limitDirectoryItems(filtered, limit),
    [filtered, limit],
  );
  const hasMore = visible.length < filtered.length;

  function buildSeeAllHref() {
    const base = seeAllHref ?? "/tiendas";
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== ALL_OPTION) params.set("categoria", category);
    if (province !== ALL_OPTION) params.set("provincia", province);
    if (neighborhood !== ALL_OPTION) params.set("barrio", neighborhood);
    const queryString = params.toString();
    return queryString ? `${base}?${queryString}` : base;
  }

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
          <span className="landing-kicker text-xs font-semibold uppercase tracking-[0.2em]">
            {kicker}
          </span>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--brand-ink)]">
            {title}
          </h2>
          <p className="mt-2 max-w-2xl text-[var(--brand-ink-soft)]">
            {description}
          </p>
        </div>
        <p className="text-sm font-medium text-[var(--brand-strong)]">
          {hasMore
            ? `Mostrando ${visible.length} de ${filtered.length} tiendas`
            : `${filtered.length} ${filtered.length === 1 ? "tienda" : "tiendas"}`}
        </p>
      </div>

      <div className="mt-6 rounded-3xl border border-[var(--brand-border)] bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <label className="relative block">
            <span className="sr-only">Buscar tiendas</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-strong)]" />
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
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-[var(--brand-strong)] underline hover:text-[var(--brand-ink)]"
          >
            <X className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        ) : null}
      </div>

      {showMap ? (
        <div className="mt-6 overflow-hidden rounded-3xl border border-[var(--brand-border)] bg-white p-3 shadow-sm">
          <div className="mb-3 flex items-center gap-2 px-1 text-sm text-[var(--brand-ink-soft)]">
            <MapPin className="h-4 w-4 text-[var(--brand-strong)]" />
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
        <div className="mt-8 rounded-2xl border border-dashed border-[var(--brand-border)] bg-white p-10 text-center">
          <Store className="mx-auto h-8 w-8 text-[var(--brand-primary)]" />
          <p className="mt-3 font-medium text-[var(--brand-ink)]">
            No encontramos tiendas con esos filtros.
          </p>
          <p className="mt-1 text-sm text-[var(--brand-ink-soft)]">
            Probá con otra categoría, producto o zona.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <Link
              key={item.id}
              href={`/${item.slug}`}
              className="group brand-card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:shadow-md"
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
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-sm font-semibold text-onprimary">
                    {item.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--brand-ink)] group-hover:underline">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-[var(--brand-strong)]">
                    {item.category}
                  </p>
                </div>
              </div>

              <p className="mt-3 line-clamp-2 text-sm text-[var(--brand-ink-soft)]">
                {item.profile}
              </p>

              <p className="mt-3 flex items-center gap-1.5 text-xs text-[var(--brand-ink-soft)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                {[item.neighborhood, item.province].filter(Boolean).join(", ") ||
                  item.address}
              </p>

              {item.products.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.products.slice(0, 3).map((product) => (
                    <span
                      key={product}
                      className="rounded-full bg-[var(--brand-secondary)] px-2 py-0.5 text-xs text-[var(--brand-ink)]"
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

      {hasMore ? (
        <div className="mt-8 flex justify-center">
          <Link href={buildSeeAllHref()} className="btn-brand">
            Ver todas las Dittas
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : null}

      {!showMap && filtered.length > 0 ? (
        <p className="mt-4 text-sm text-[var(--brand-ink-soft)]">
          Elegí una provincia o un barrio para ver las tiendas en el mapa.
        </p>
      ) : null}
    </section>
  );
}
