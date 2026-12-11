import type { Analytics, Visit } from "@/lib/types";
import {
  mapOrder,
  mapVisit,
  type OrderRow,
  type VisitRow,
} from "../supabase-mappers";
import { ensure, getClient } from "./client";

export async function recordVisit(
  storeId: string,
  sessionId: string,
  path: string,
): Promise<Visit> {
  const { data, error } = await getClient()
    .from("visits")
    .insert({ store_id: storeId, session_id: sessionId, path })
    .select("*")
    .single();

  ensure(error, "No pudimos registrar la visita.");
  return mapVisit(data as VisitRow);
}

export async function getAnalytics(storeId: string): Promise<Analytics> {
  const [visitsResult, ordersResult] = await Promise.all([
    getClient().from("visits").select("session_id").eq("store_id", storeId),
    getClient()
      .from("orders")
      .select("*, order_items(*)")
      .eq("store_id", storeId)
      .order("created_at", { ascending: false }),
  ]);

  ensure(visitsResult.error, "No pudimos leer las visitas.");
  ensure(ordersResult.error, "No pudimos leer los pedidos.");

  const sessions = new Set(
    ((visitsResult.data ?? []) as Array<{ session_id: string }>).map(
      (visit) => visit.session_id,
    ),
  );
  const orders = ((ordersResult.data ?? []) as OrderRow[]).map(mapOrder);
  const paid = orders.filter((order) => order.status === "paid");

  return {
    visits: sessions.size,
    orders: paid.length,
    revenueCents: paid.reduce((sum, order) => sum + order.totalCents, 0),
    recentOrders: orders.slice(0, 5),
  };
}

export async function deleteVisitsBefore(cutoff: string): Promise<number> {
  const { data, error } = await getClient()
    .from("visits")
    .delete()
    .lt("created_at", cutoff)
    .select("id");

  ensure(error, "No pudimos limpiar las visitas antiguas.");
  return data?.length ?? 0;
}
