import { normalizeLocationText } from "@/lib/locations";
import type { Product, Store } from "@/lib/types";

export interface StoreDirectoryItem {
  id: string;
  slug: string;
  name: string;
  profile: string;
  photoUrl: string | null;
  address: string;
  category: string;
  neighborhood: string;
  province: string;
  latitude: number | null;
  longitude: number | null;
  plan: Store["plan"];
  products: string[];
}

export interface StoreDirectoryFilters {
  query?: string;
  category?: string;
  province?: string;
  neighborhood?: string;
}

export const ALL_OPTION = "Todos";

export function buildDirectoryItem(
  store: Store,
  products: Product[],
): StoreDirectoryItem {
  return {
    id: store.id,
    slug: store.slug,
    name: store.name,
    profile: store.profile,
    photoUrl: store.photoUrl,
    address: store.address,
    category: store.category,
    neighborhood: store.neighborhood,
    province: store.province,
    latitude: store.latitude,
    longitude: store.longitude,
    plan: store.plan,
    products: products.map((product) => product.name),
  };
}

export function filterStores(
  items: StoreDirectoryItem[],
  filters: StoreDirectoryFilters,
): StoreDirectoryItem[] {
  const query = normalizeLocationText(filters.query ?? "");
  const category = normalizeLocationText(filters.category ?? "");
  const province = normalizeLocationText(filters.province ?? "");
  const neighborhood = normalizeLocationText(filters.neighborhood ?? "");

  return items.filter((item) => {
    if (category && normalizeLocationText(item.category) !== category) {
      return false;
    }

    if (province && normalizeLocationText(item.province) !== province) {
      return false;
    }

    if (
      neighborhood &&
      !normalizeLocationText(item.neighborhood).includes(neighborhood)
    ) {
      return false;
    }

    if (!query) return true;

    return [item.name, item.category, item.neighborhood, item.province, ...item.products]
      .map(normalizeLocationText)
      .some((value) => value.includes(query));
  });
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

export function listCategories(items: StoreDirectoryItem[]): string[] {
  return uniqueSorted(items.map((item) => item.category));
}

export function listProvinces(items: StoreDirectoryItem[]): string[] {
  return uniqueSorted(items.map((item) => item.province));
}

export function listNeighborhoods(
  items: StoreDirectoryItem[],
  province?: string,
): string[] {
  const normalizedProvince = normalizeLocationText(province ?? "");
  return uniqueSorted(
    items
      .filter(
        (item) =>
          !normalizedProvince ||
          normalizeLocationText(item.province) === normalizedProvince,
      )
      .map((item) => item.neighborhood),
  );
}

export function hasLocationFilter(filters: StoreDirectoryFilters): boolean {
  return Boolean(
    (filters.province && filters.province !== ALL_OPTION) ||
      (filters.neighborhood && filters.neighborhood !== ALL_OPTION),
  );
}

/** Detecta búsquedas libres por barrio o provincia (por ejemplo “Palermo”). */
export function queryMatchesLocation(
  items: StoreDirectoryItem[],
  query?: string,
): boolean {
  const normalized = normalizeLocationText(query ?? "");
  if (normalized.length < 3) return false;

  return items.some((item) =>
    [item.neighborhood, item.province].some((value) =>
      normalizeLocationText(value).includes(normalized),
    ),
  );
}
