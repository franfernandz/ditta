import type {
  MiCorreoEnvironment,
  Order,
  ShippingDeliveryType,
  Store,
} from "@/lib/types";
import {
  packageForUnits,
  provinceCodeFor,
  validatePackageDimensions,
  type PackageDimensions,
  type ShippingAgency,
  type ShippingQuote,
} from "@/lib/shipping";

/**
 * Cliente de la API MiCorreo de Correo Argentino.
 *
 * La API usa JWT: primero se obtiene el token con HTTP Basic Auth y después se
 * envía como Bearer. Las credenciales viven por tienda (base de datos) y nunca
 * se exponen al cliente.
 */
const BASE_URLS: Record<MiCorreoEnvironment, string> = {
  test: "https://apitest.correoargentino.com.ar/micorreo/v1",
  production: "https://api.correoargentino.com.ar/micorreo/v1",
};

const TOKEN_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12000;

const tokenCache = new Map<string, { token: string; expiresAt: number }>();

export interface MiCorreoConfig {
  environment: MiCorreoEnvironment;
  customerId: string;
  user: string;
  password: string;
  originPostalCode: string;
  package: PackageDimensions;
}

export class MiCorreoError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "MiCorreoError";
    this.status = status;
  }
}

function baseUrl(config: MiCorreoConfig): string {
  return BASE_URLS[config.environment] ?? BASE_URLS.test;
}

function tokenKey(config: MiCorreoConfig): string {
  return `${config.environment}:${config.customerId}:${config.user}`;
}

export function miCorreoConfigFromStore(store: Store): MiCorreoConfig | null {
  if (!store.miCorreoEnabled) return null;

  const customerId = store.miCorreoCustomerId?.trim();
  const user = store.miCorreoUser?.trim();
  const password = store.miCorreoPassword;
  const originPostalCode = store.miCorreoOriginPostalCode?.trim();

  if (!customerId || !user || !password || !originPostalCode) return null;

  return {
    environment: store.miCorreoEnvironment ?? "test",
    customerId,
    user,
    password,
    originPostalCode,
    package: {
      weightGrams: store.packageWeightGrams ?? 1000,
      heightCm: store.packageHeightCm ?? 20,
      widthCm: store.packageWidthCm ?? 20,
      lengthCm: store.packageLengthCm ?? 20,
    },
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new MiCorreoError(
        "Correo Argentino no respondió a tiempo. Intentá de nuevo.",
        504,
      );
    }
    throw new MiCorreoError(
      "No pudimos conectar con Correo Argentino. Intentá de nuevo.",
      502,
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      message?: string;
      error?: string;
    };
    return data.message ?? data.error ?? `Error ${response.status}`;
  } catch {
    return `Error ${response.status}`;
  }
}

async function getToken(
  config: MiCorreoConfig,
  forceRefresh = false,
): Promise<string> {
  const key = tokenKey(config);
  const cached = tokenCache.get(key);

  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.token;
  }

  const credentials = Buffer.from(
    `${config.user}:${config.password}`,
  ).toString("base64");

  const response = await fetchWithTimeout(`${baseUrl(config)}/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}` },
  });

  if (!response.ok) {
    const message = await readError(response);
    throw new MiCorreoError(
      response.status === 401
        ? "Correo Argentino rechazó las credenciales de la tienda."
        : `No pudimos autenticarnos con Correo Argentino: ${message}`,
      response.status === 401 ? 401 : 502,
    );
  }

  const data = (await response.json()) as {
    token?: string;
    expires?: string;
  };

  if (!data.token) {
    throw new MiCorreoError(
      "Correo Argentino no devolvió un token de acceso.",
      502,
    );
  }

  tokenCache.set(key, {
    token: data.token,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });

  return data.token;
}

async function miCorreoRequest<T>(
  config: MiCorreoConfig,
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = await getToken(config);
  const response = await fetchWithTimeout(`${baseUrl(config)}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (response.status === 401 && retry) {
    tokenCache.delete(tokenKey(config));
    await getToken(config, true);
    return miCorreoRequest<T>(config, path, init, false);
  }

  if (!response.ok) {
    throw new MiCorreoError(await readError(response), response.status);
  }

  return (await response.json()) as T;
}

interface RateResponse {
  validTo?: string;
  rates?: Array<{
    deliveredType?: string;
    productType?: string;
    productName?: string;
    price?: number | string;
    deliveryTimeMin?: string;
    deliveryTimeMax?: string;
  }>;
}

export async function quoteMiCorreoRates(
  config: MiCorreoConfig,
  input: {
    postalCodeDestination: string;
    deliveredType: ShippingDeliveryType;
    units: number;
  },
): Promise<ShippingQuote[]> {
  const dimensions = packageForUnits(config.package, input.units);
  const packageError = validatePackageDimensions(dimensions);
  if (packageError) throw new MiCorreoError(packageError, 422);

  const data = await miCorreoRequest<RateResponse>(config, "/rates", {
    method: "POST",
    body: JSON.stringify({
      customerId: config.customerId,
      postalCodeOrigin: config.originPostalCode,
      postalCodeDestination: input.postalCodeDestination,
      deliveredType: input.deliveredType,
      dimensions,
    }),
  });

  return (data.rates ?? [])
    .map((rate) => {
      const price = Number(rate.price);
      return {
        deliveredType:
          rate.deliveredType === "S" ? ("S" as const) : ("D" as const),
        productType: rate.productType ?? "CP",
        productName: rate.productName ?? "Correo Argentino",
        costCents: Number.isFinite(price) ? Math.round(price * 100) : NaN,
        deliveryTimeMin: rate.deliveryTimeMin ?? null,
        deliveryTimeMax: rate.deliveryTimeMax ?? null,
      };
    })
    .filter(
      (rate) =>
        Number.isFinite(rate.costCents) &&
        rate.deliveredType === input.deliveredType,
    )
    .sort((a, b) => a.costCents - b.costCents);
}

interface AgencyResponse {
  code?: string;
  name?: string;
  phone?: string;
  email?: string;
  status?: string;
  services?: { packageReception?: boolean };
  location?: {
    address?: {
      streetName?: string;
      streetNumber?: string;
      city?: string;
      locality?: string;
    };
  };
}

export async function listMiCorreoAgencies(
  config: MiCorreoConfig,
  provinceCode: string,
): Promise<ShippingAgency[]> {
  const query = new URLSearchParams({
    customerId: config.customerId,
    provinceCode,
  });

  const data = await miCorreoRequest<AgencyResponse[] | null>(
    config,
    `/agencies?${query.toString()}`,
  );

  return (Array.isArray(data) ? data : [])
    .filter(
      (agency) =>
        (!agency.status || agency.status === "ACTIVE") &&
        agency.services?.packageReception !== false,
    )
    .map((agency) => {
      const address = agency.location?.address;
      return {
        code: agency.code?.trim() ?? "",
        name: agency.name?.trim() ?? "",
        city: address?.city ?? address?.locality ?? "",
        address: [address?.streetName, address?.streetNumber]
          .filter(Boolean)
          .join(" "),
        phone: agency.phone?.trim() ?? "",
        email: agency.email?.trim() ?? "",
      };
    })
    .filter((agency) => agency.code && agency.name)
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export interface MiCorreoImportResult {
  createdAt: string | null;
  reference: string;
}

/**
 * Importa a MiCorreo el envío de un pedido pagado. La API no devuelve un
 * número de seguimiento en este endpoint; se guarda la orden externa como
 * referencia para consultarlo después desde MiCorreo.
 */
export async function importMiCorreoShipment(
  config: MiCorreoConfig,
  order: Order,
  store: Store,
): Promise<MiCorreoImportResult> {
  if (!order.shipping) {
    throw new MiCorreoError("El pedido no tiene un envío para importar.", 400);
  }

  const units = order.items.reduce((sum, item) => sum + item.quantity, 1);
  const dimensions = packageForUnits(config.package, units);
  const packageError = validatePackageDimensions(dimensions);
  if (packageError) throw new MiCorreoError(packageError, 422);

  const address = order.shipping.address;
  const orderNumber = order.id.slice(0, 8).toUpperCase();
  const originProvinceCode = provinceCodeFor(store.province) ?? "";

  const data = await miCorreoRequest<{ createdAt?: string }>(
    config,
    "/shipping/import",
    {
      method: "POST",
      body: JSON.stringify({
        customerId: config.customerId,
        extOrderId: order.id,
        orderNumber,
        sender: {
          name: store.name,
          phone: store.contact || null,
          cellPhone: store.whatsapp || null,
          email: store.email || null,
          originAddress: {
            streetName: null,
            streetNumber: null,
            floor: null,
            apartment: null,
            city: store.neighborhood || null,
            provinceCode: originProvinceCode,
            postalCode: config.originPostalCode,
          },
        },
        recipient: {
          name: order.customerName,
          phone: order.customerPhone,
          cellPhone: order.customerPhone,
          email: order.customerEmail,
        },
        shipping: {
          deliveryType: order.shipping.deliveredType,
          agency:
            order.shipping.deliveredType === "S"
              ? order.shipping.agencyCode
              : null,
          address: {
            streetName: address.streetName || null,
            streetNumber: address.streetNumber || null,
            floor: address.floor,
            apartment: address.apartment,
            city: address.city || null,
            provinceCode: address.provinceCode,
            postalCode: address.postalCode,
          },
          productType: order.shipping.productType,
          weight: dimensions.weightGrams,
          height: dimensions.heightCm,
          length: dimensions.lengthCm,
          width: dimensions.widthCm,
          declaredValue: Math.round(order.totalCents) / 100,
        },
      }),
    },
  );

  return {
    createdAt: data.createdAt ?? null,
    reference: orderNumber,
  };
}

interface TrackingResponse {
  trackingNumber?: string;
  events?: Array<{
    event?: string;
    date?: string;
    branch?: string;
    status?: string;
  }>;
}

export async function trackMiCorreoShipment(
  config: MiCorreoConfig,
  shippingId: string,
): Promise<{
  trackingNumber: string | null;
  events: NonNullable<TrackingResponse["events"]>;
}> {
  const query = new URLSearchParams({ shippingId });
  const data = await miCorreoRequest<TrackingResponse>(
    config,
    `/shipping/tracking?${query.toString()}`,
    { method: "GET" },
  );

  return {
    trackingNumber: data.trackingNumber ?? null,
    events: data.events ?? [],
  };
}
