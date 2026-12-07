import type {
  MiCorreoEnvironment,
  ShippingAddress,
  ShippingDeliveryType,
  Store,
} from "@/lib/types";
import { normalizeLocationText } from "@/lib/locations";

export const MI_CORREO_ENVIRONMENTS: MiCorreoEnvironment[] = [
  "test",
  "production",
];

export const SHIPPING_DELIVERY_LABELS: Record<ShippingDeliveryType, string> = {
  D: "Entrega a domicilio",
  S: "Retiro en sucursal",
};

export const DEFAULT_PACKAGE = {
  weightGrams: 1000,
  heightCm: 20,
  widthCm: 20,
  lengthCm: 20,
} as const;

export const MAX_WEIGHT_GRAMS = 50000;
export const MAX_SIDE_CM = 200;
export const MAX_SIDES_SUM_CM = 300;

/** Códigos de provincia que usa MiCorreo. */
const PROVINCE_CODES: Record<string, string> = {
  salta: "A",
  "buenos aires": "B",
  "provincia de buenos aires": "B",
  caba: "C",
  "ciudad autonoma de buenos aires": "C",
  "ciudad autonoma buenos aires": "C",
  "ciudad de buenos aires": "C",
  "capital federal": "C",
  "san luis": "D",
  "entre rios": "E",
  "la rioja": "F",
  "santiago del estero": "G",
  chaco: "H",
  "san juan": "J",
  catamarca: "K",
  "la pampa": "L",
  mendoza: "M",
  misiones: "N",
  formosa: "P",
  neuquen: "Q",
  "rio negro": "R",
  "santa fe": "S",
  tucuman: "T",
  chubut: "U",
  "tierra del fuego": "V",
  corrientes: "W",
  cordoba: "X",
  jujuy: "Y",
  "santa cruz": "Z",
};

const PROVINCE_NAMES = new Map(
  Object.entries(PROVINCE_CODES).map(([name, code]) => [code, name]),
);

const CANONICAL_PROVINCE_NAMES: Record<string, string> = {
  A: "Salta",
  B: "Buenos Aires",
  C: "CABA",
  D: "San Luis",
  E: "Entre Ríos",
  F: "La Rioja",
  G: "Santiago del Estero",
  H: "Chaco",
  J: "San Juan",
  K: "Catamarca",
  L: "La Pampa",
  M: "Mendoza",
  N: "Misiones",
  P: "Formosa",
  Q: "Neuquén",
  R: "Río Negro",
  S: "Santa Fe",
  T: "Tucumán",
  U: "Chubut",
  V: "Tierra del Fuego",
  W: "Corrientes",
  X: "Córdoba",
  Y: "Jujuy",
  Z: "Santa Cruz",
};

export function provinceCodeFor(province: string): string | null {
  const normalized = normalizeLocationText(province);
  if (!normalized) return null;
  return PROVINCE_CODES[normalized] ?? null;
}

export function provinceNameForCode(code: string): string | null {
  const normalized = code.trim().toUpperCase();
  return (
    CANONICAL_PROVINCE_NAMES[normalized] ??
    PROVINCE_NAMES.get(normalized) ??
    null
  );
}

export function normalizePostalCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

/** Acepta CP de 4 dígitos o CPA (letra + 4 dígitos + 3 letras). */
export function isValidPostalCode(value: string): boolean {
  const normalized = normalizePostalCode(value);
  return /^\d{4}$/.test(normalized) || /^[A-Z]\d{4}[A-Z]{3}$/.test(normalized);
}

export interface PackageDimensions {
  weightGrams: number;
  heightCm: number;
  widthCm: number;
  lengthCm: number;
}

export function isMiCorreoConfigured(store: Store): boolean {
  return Boolean(
    store.miCorreoEnabled &&
      store.miCorreoCustomerId?.trim() &&
      store.miCorreoUser?.trim() &&
      store.miCorreoPassword?.trim() &&
      store.miCorreoOriginPostalCode &&
      isValidPostalCode(store.miCorreoOriginPostalCode),
  );
}

export function packageFromStore(store: Store): PackageDimensions {
  return {
    weightGrams: store.packageWeightGrams ?? DEFAULT_PACKAGE.weightGrams,
    heightCm: store.packageHeightCm ?? DEFAULT_PACKAGE.heightCm,
    widthCm: store.packageWidthCm ?? DEFAULT_PACKAGE.widthCm,
    lengthCm: store.packageLengthCm ?? DEFAULT_PACKAGE.lengthCm,
  };
}

/**
 * MiCorreo cotiza un paquete lógico. Para pedidos con varios ítems se mantiene
 * la caja configurada y se multiplica el peso por la cantidad de unidades.
 */
export function packageForUnits(
  base: PackageDimensions,
  units: number,
): PackageDimensions {
  const quantity = Math.max(1, Math.floor(units));
  return {
    weightGrams: Math.max(1, Math.round(base.weightGrams * quantity)),
    heightCm: base.heightCm,
    widthCm: base.widthCm,
    lengthCm: base.lengthCm,
  };
}

export function validatePackageDimensions(
  dimensions: PackageDimensions,
): string | null {
  const { weightGrams, heightCm, widthCm, lengthCm } = dimensions;
  const integers = [weightGrams, heightCm, widthCm, lengthCm];

  if (integers.some((value) => !Number.isInteger(value) || value < 1)) {
    return "Las medidas del paquete deben ser números enteros mayores a 0.";
  }

  if (weightGrams > MAX_WEIGHT_GRAMS) {
    return `El peso máximo por envío es ${MAX_WEIGHT_GRAMS} g.`;
  }

  if (
    heightCm > MAX_SIDE_CM ||
    widthCm > MAX_SIDE_CM ||
    lengthCm > MAX_SIDE_CM
  ) {
    return `Cada lado puede medir como máximo ${MAX_SIDE_CM} cm.`;
  }

  if (heightCm + widthCm + lengthCm > MAX_SIDES_SUM_CM) {
    return `La suma de los lados no puede superar ${MAX_SIDES_SUM_CM} cm.`;
  }

  return null;
}

export interface ShippingAddressInput {
  streetName?: string;
  streetNumber?: string;
  floor?: string | null;
  apartment?: string | null;
  city?: string;
  province?: string;
  postalCode?: string;
  agencyCode?: string | null;
  agencyName?: string | null;
}

export function validateShippingAddress(
  input: ShippingAddressInput,
  deliveredType: ShippingDeliveryType,
): string | null {
  if (!isValidPostalCode(input.postalCode ?? "")) {
    return "Ingresá un código postal válido (4 dígitos o CPA).";
  }

  if (!input.province?.trim()) {
    return "Elegí la provincia de entrega.";
  }

  if (!provinceCodeFor(input.province)) {
    return "La provincia elegida no es válida para Correo Argentino.";
  }

  if (deliveredType === "S") {
    if (!input.agencyCode?.trim()) {
      return "Elegí la sucursal de Correo Argentino donde retirar el envío.";
    }
    return null;
  }

  if (!input.streetName?.trim() || !input.streetNumber?.trim()) {
    return "Completá la calle y el número de entrega.";
  }

  if (!input.city?.trim()) {
    return "Completá la ciudad de entrega.";
  }

  return null;
}

export function buildShippingAddress(
  input: ShippingAddressInput,
): ShippingAddress {
  const postalCode = normalizePostalCode(input.postalCode ?? "");
  const province = input.province?.trim() ?? "";
  const provinceCode = provinceCodeFor(province);

  if (!provinceCode) {
    throw new Error("La provincia elegida no es válida para Correo Argentino.");
  }

  return {
    streetName: input.streetName?.trim() ?? "",
    streetNumber: input.streetNumber?.trim() ?? "",
    floor: input.floor?.trim() || null,
    apartment: input.apartment?.trim() || null,
    city: input.city?.trim() ?? "",
    province,
    provinceCode,
    postalCode,
  };
}

export interface ShippingQuote {
  deliveredType: ShippingDeliveryType;
  productType: string;
  productName: string;
  costCents: number;
  deliveryTimeMin: string | null;
  deliveryTimeMax: string | null;
}

export interface ShippingAgency {
  code: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
}

export function describeDeliveryTime(quote: ShippingQuote): string {
  if (quote.deliveryTimeMin && quote.deliveryTimeMax) {
    return `${quote.deliveryTimeMin} a ${quote.deliveryTimeMax} días hábiles`;
  }
  if (quote.deliveryTimeMax) {
    return `Hasta ${quote.deliveryTimeMax} días hábiles`;
  }
  return "Plazo a confirmar";
}
