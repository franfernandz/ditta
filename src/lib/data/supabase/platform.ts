import type { Order, Product, Reservation, Store } from "@/lib/types";
import {
  computePlatformAnalytics,
  type PlatformAnalytics,
} from "@/lib/platform-analytics";
import { ensure, getClient } from "./client";

interface StoreRow {
  id: string;
  status: string;
  plan: string;
  profile: string;
  photo_url: string | null;
  address: string;
  contact: string;
  created_at: string;
}

interface ProductRow {
  id: string;
  store_id: string;
  status: string;
}

interface OrderRow {
  id: string;
  store_id: string;
  status: string;
  total_cents: number;
}

interface VisitRow {
  store_id: string;
  session_id: string;
}

interface ReservationRow {
  store_id: string;
  status: string;
  slot_start: string;
}

/**
 * Dashboard de plataforma en una sola pasada.
 *
 * Se traen solo las columnas necesarias para evitar el patrón N+1 que tenía
 * la página (una consulta de productos por tienda). Si el volumen de visitas
 * crece, el siguiente paso es una vista materializada diaria.
 */
export async function getPlatformAnalytics(): Promise<PlatformAnalytics> {
  const db = getClient();
  const [storesResult, productsResult, ordersResult, visitsResult, reservationsResult] =
    await Promise.all([
      db
        .from("stores")
        .select("id,status,plan,profile,photo_url,address,contact,created_at"),
      db.from("products").select("id,store_id,status"),
      db.from("orders").select("id,store_id,status,total_cents"),
      db.from("visits").select("store_id,session_id"),
      db.from("reservations").select("store_id,status,slot_start"),
    ]);

  ensure(storesResult.error, "No pudimos leer las tiendas.");
  ensure(productsResult.error, "No pudimos leer los productos.");
  ensure(ordersResult.error, "No pudimos leer los pedidos.");
  ensure(visitsResult.error, "No pudimos leer las visitas.");
  ensure(reservationsResult.error, "No pudimos leer las reservas.");

  return computePlatformAnalytics({
    stores: ((storesResult.data ?? []) as StoreRow[]).map((row) => ({
      id: row.id,
      status: row.status as Store["status"],
      plan: row.plan as Store["plan"],
      profile: row.profile,
      photoUrl: row.photo_url,
      address: row.address,
      contact: row.contact,
      createdAt: row.created_at,
    })),
    products: ((productsResult.data ?? []) as ProductRow[]).map((row) => ({
      id: row.id,
      storeId: row.store_id,
      status: row.status as Product["status"],
    })),
    orders: ((ordersResult.data ?? []) as OrderRow[]).map((row) => ({
      id: row.id,
      storeId: row.store_id,
      status: row.status as Order["status"],
      totalCents: row.total_cents,
    })),
    visits: ((visitsResult.data ?? []) as VisitRow[]).map((row) => ({
      storeId: row.store_id,
      sessionId: row.session_id,
    })),
    reservations: ((reservationsResult.data ?? []) as ReservationRow[]).map(
      (row) => ({
        storeId: row.store_id,
        status: row.status as Reservation["status"],
        slotStart: row.slot_start,
      }),
    ),
  });
}
