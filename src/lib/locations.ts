/**
 * Catálogo de ubicaciones y categorías para el directorio público de tiendas.
 *
 * Las coordenadas de provincia se usan como respaldo cuando una tienda no
 * guardó una ubicación exacta. El pequeño desplazamiento determinístico evita
 * que todos los locales de una misma provincia queden apilados en el mapa.
 */

export const STORE_CATEGORIES = [
  "Arte y diseño",
  "Artesanías",
  "Belleza y cuidado",
  "Gastronomía",
  "Hogar y deco",
  "Indumentaria y accesorios",
  "Servicios",
  "Tecnología",
  "Otros",
] as const;

export type StoreCategory = (typeof STORE_CATEGORIES)[number];

export interface ProvinceInfo {
  name: string;
  latitude: number;
  longitude: number;
}

export const PROVINCES: ProvinceInfo[] = [
  { name: "CABA", latitude: -34.6037, longitude: -58.3816 },
  { name: "Buenos Aires", latitude: -34.9215, longitude: -57.9545 },
  { name: "Catamarca", latitude: -28.4696, longitude: -65.7795 },
  { name: "Chaco", latitude: -27.4514, longitude: -58.9867 },
  { name: "Chubut", latitude: -43.3002, longitude: -65.1023 },
  { name: "Córdoba", latitude: -31.4201, longitude: -64.1888 },
  { name: "Corrientes", latitude: -27.4692, longitude: -58.8306 },
  { name: "Entre Ríos", latitude: -31.7413, longitude: -60.5175 },
  { name: "Formosa", latitude: -26.1775, longitude: -58.1781 },
  { name: "Jujuy", latitude: -24.1858, longitude: -65.2995 },
  { name: "La Pampa", latitude: -36.6167, longitude: -64.2833 },
  { name: "La Rioja", latitude: -29.4131, longitude: -66.8558 },
  { name: "Mendoza", latitude: -32.8895, longitude: -68.8458 },
  { name: "Misiones", latitude: -27.3671, longitude: -55.8961 },
  { name: "Neuquén", latitude: -38.9516, longitude: -68.0591 },
  { name: "Río Negro", latitude: -40.8135, longitude: -62.9967 },
  { name: "Salta", latitude: -24.7821, longitude: -65.4232 },
  { name: "San Juan", latitude: -31.5375, longitude: -68.5364 },
  { name: "San Luis", latitude: -33.295, longitude: -66.3356 },
  { name: "Santa Cruz", latitude: -51.6226, longitude: -69.2181 },
  { name: "Santa Fe", latitude: -31.6107, longitude: -60.6973 },
  { name: "Santiago del Estero", latitude: -27.7951, longitude: -64.2615 },
  { name: "Tierra del Fuego", latitude: -54.8019, longitude: -68.303 },
  { name: "Tucumán", latitude: -26.8083, longitude: -65.2176 },
];

export function normalizeLocationText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function findProvince(name: string): ProvinceInfo | null {
  const normalized = normalizeLocationText(name);
  if (!normalized) return null;

  return (
    PROVINCES.find(
      (province) => normalizeLocationText(province.name) === normalized,
    ) ?? null
  );
}

function hashFraction(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

export interface StoreLocationInput {
  id: string;
  latitude: number | null;
  longitude: number | null;
  province: string;
  neighborhood: string;
}

/** Coordenadas exactas o, en su defecto, el centro de la provincia con un
 * desplazamiento determinístico para separar los marcadores. */
export function resolveStoreCoordinates(
  store: StoreLocationInput,
): { latitude: number; longitude: number } | null {
  if (
    typeof store.latitude === "number" &&
    Number.isFinite(store.latitude) &&
    typeof store.longitude === "number" &&
    Number.isFinite(store.longitude)
  ) {
    return { latitude: store.latitude, longitude: store.longitude };
  }

  const province = findProvince(store.province);
  if (!province) return null;

  const seed = `${store.id}:${store.neighborhood}`;
  const latitudeOffset = (hashFraction(seed) - 0.5) * 0.12;
  const longitudeOffset = (hashFraction(`${seed}:lng`) - 0.5) * 0.12;

  return {
    latitude: province.latitude + latitudeOffset,
    longitude: province.longitude + longitudeOffset,
  };
}
