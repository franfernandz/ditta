import type { Reservation } from "@/lib/types";
import {
  mapReservation,
  type ReservationRow,
} from "../supabase-mappers";
import { ensure, getClient } from "./client";

export async function listReservations(
  storeId: string,
  productId?: string,
): Promise<Reservation[]> {
  let query = getClient()
    .from("reservations")
    .select("*")
    .eq("store_id", storeId)
    .order("slot_start");

  if (productId) query = query.eq("product_id", productId);

  const { data, error } = await query;
  ensure(error, "No pudimos leer los turnos.");
  return ((data ?? []) as ReservationRow[]).map(mapReservation);
}
