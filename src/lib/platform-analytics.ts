import type { Order, Product, Reservation, Store, Visit } from "@/lib/types";
import { isStoreProfileComplete } from "@/lib/onboarding";

/**
 * Métricas agregadas de la plataforma.
 *
 * Función pura: recibe los datos mínimos de cada entidad y devuelve los
 * números que consume `/tienda-admin`. Así el backend JSON y Supabase
 * comparten exactamente las mismas reglas y se pueden testear sin red.
 */

export interface PlatformStoreInput {
  id: string;
  status: Store["status"];
  plan: Store["plan"];
  profile: string;
  photoUrl: string | null;
  address: string;
  contact: string;
  createdAt: string;
}

export interface PlatformProductInput {
  id: string;
  storeId: string;
  status: Product["status"];
}

export interface PlatformOrderInput {
  id: string;
  storeId: string;
  status: Order["status"];
  totalCents: number;
}

export interface PlatformVisitInput {
  storeId: string;
  sessionId: string;
}

export interface PlatformReservationInput {
  storeId: string;
  status: Reservation["status"];
  slotStart: string;
}

export interface PlatformAnalyticsInput {
  stores: PlatformStoreInput[];
  products: PlatformProductInput[];
  orders: PlatformOrderInput[];
  visits: PlatformVisitInput[];
  reservations: PlatformReservationInput[];
  now?: Date;
}

export interface PlatformAnalytics {
  stores: {
    total: number;
    active: number;
    suspended: number;
    trial: number;
    pro: number;
    newLast30Days: number;
  };
  /** Embudo de activación de vendedores. */
  funnel: {
    registered: number;
    profileComplete: number;
    firstProduct: number;
    firstPaidOrder: number;
  };
  catalog: {
    publishedProducts: number;
    totalProducts: number;
    /** Ítems no archivados por tienda, para la tabla de plataforma. */
    storeItems: Record<string, number>;
  };
  commerce: {
    orders: number;
    paidOrders: number;
    pendingOrders: number;
    revenueCents: number;
    reservations: number;
    upcomingReservations: number;
  };
  traffic: {
    uniqueVisitors: number;
    /** Pedidos pagados por cada 100 visitantes únicos. */
    conversionRate: number;
  };
  trialToPremium: {
    /** Pro sobre el total de tiendas, como foto del estado actual. */
    rate: number;
  };
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export function computePlatformAnalytics(
  input: PlatformAnalyticsInput,
): PlatformAnalytics {
  const now = (input.now ?? new Date()).getTime();
  const { stores, products, orders, visits, reservations } = input;

  const activeProducts = products.filter(
    (product) => product.status === "active",
  );
  const storeIdsWithProduct = new Set(
    activeProducts.map((product) => product.storeId),
  );
  const paidOrders = orders.filter((order) => order.status === "paid");
  const storeIdsWithPaidOrder = new Set(
    paidOrders.map((order) => order.storeId),
  );

  const uniqueVisitors = new Set(
    visits.map((visit) => `${visit.storeId}:${visit.sessionId}`),
  ).size;

  const upcomingReservations = reservations.filter(
    (reservation) =>
      (reservation.status === "confirmed" ||
        reservation.status === "selected") &&
      new Date(reservation.slotStart).getTime() > now,
  ).length;

  const trial = stores.filter((store) => store.plan === "trial").length;
  const pro = stores.filter((store) => store.plan === "pro").length;

  const storeItems: Record<string, number> = {};
  for (const product of products) {
    if (product.status === "archived") continue;
    storeItems[product.storeId] = (storeItems[product.storeId] ?? 0) + 1;
  }

  return {
    stores: {
      total: stores.length,
      active: stores.filter((store) => store.status === "active").length,
      suspended: stores.filter((store) => store.status === "suspended").length,
      trial,
      pro,
      newLast30Days: stores.filter(
        (store) => now - new Date(store.createdAt).getTime() <= THIRTY_DAYS_MS,
      ).length,
    },
    funnel: {
      registered: stores.length,
      profileComplete: stores.filter((store) =>
        isStoreProfileComplete(store),
      ).length,
      firstProduct: stores.filter((store) =>
        storeIdsWithProduct.has(store.id),
      ).length,
      firstPaidOrder: stores.filter((store) =>
        storeIdsWithPaidOrder.has(store.id),
      ).length,
    },
    catalog: {
      publishedProducts: activeProducts.length,
      totalProducts: products.length,
      storeItems,
    },
    commerce: {
      orders: orders.length,
      paidOrders: paidOrders.length,
      pendingOrders: orders.filter(
        (order) => order.status === "pending_payment",
      ).length,
      revenueCents: paidOrders.reduce(
        (sum, order) => sum + order.totalCents,
        0,
      ),
      reservations: reservations.length,
      upcomingReservations,
    },
    traffic: {
      uniqueVisitors,
      conversionRate:
        uniqueVisitors === 0
          ? 0
          : Math.round((paidOrders.length / uniqueVisitors) * 1000) / 10,
    },
    trialToPremium: {
      rate:
        trial + pro === 0 ? 0 : Math.round((pro / (trial + pro)) * 1000) / 10,
    },
  };
}
