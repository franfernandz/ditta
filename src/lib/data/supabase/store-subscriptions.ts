
import type {
  StoreSubscription,
  StoreSubscriptionStatus,
} from "@/lib/types";
import {
  mapStoreSubscription,
  toStoreSubscriptionInsert,
  toStoreSubscriptionPatch,
  type StoreSubscriptionRow,
} from "../supabase-mappers";
import { ensure, ensureUnique, getClient, isUuid } from "./client";

const CURRENT_STATUSES: StoreSubscriptionStatus[] = [
  "pending",
  "authorized",
  "paused",
];

export async function createStoreSubscription(
  input: Omit<StoreSubscription, "id" | "createdAt" | "updatedAt">,
): Promise<StoreSubscription> {
  const { data, error } = await getClient()
    .from("store_subscriptions")
    .insert(toStoreSubscriptionInsert(input))
    .select("*")
    .single();

  ensureUnique(
    error,
    "La tienda ya tiene una suscripción vigente.",
    "No pudimos crear la suscripción.",
  );

if (!data) {
  throw new Error("No pudimos recuperar la suscripción creada.");
}

  return mapStoreSubscription(data as StoreSubscriptionRow);
}

export async function getActiveStoreSubscription(
  storeId: string,
): Promise<StoreSubscription | null> {
  if (!isUuid(storeId)) return null;

  const { data, error } = await getClient()
    .from("store_subscriptions")
    .select("*")
    .eq("store_id", storeId)
    .in("status", CURRENT_STATUSES)
    .maybeSingle();

  ensure(error, "No pudimos consultar la suscripción de la tienda.");

  return data ? mapStoreSubscription(data as StoreSubscriptionRow) : null;
}

export async function getStoreSubscriptionByMpPreapprovalId(
  preapprovalId: string,
): Promise<StoreSubscription | null> {
  const normalizedId = preapprovalId.trim();

  if (!normalizedId) return null;

  const { data, error } = await getClient()
    .from("store_subscriptions")
    .select("*")
    .eq("mp_preapproval_id", normalizedId)
    .maybeSingle();

  ensure(
    error,
    "No pudimos consultar la suscripción de Mercado Pago.",
  );

  return data
    ? mapStoreSubscription(data as StoreSubscriptionRow)
    : null;
}

export async function listStoreSubscriptions(
  storeId: string,
): Promise<StoreSubscription[]> {
  if (!isUuid(storeId)) return [];

  const { data, error } = await getClient()
    .from("store_subscriptions")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  ensure(error, "No pudimos leer el historial de suscripciones.");

  return ((data ?? []) as StoreSubscriptionRow[]).map(
    mapStoreSubscription,
  );
}

export async function listExpiredCancelledSubscriptions(
  now: string,
): Promise<StoreSubscription[]> {
  const { data, error } = await getClient()
    .from("store_subscriptions")
    .select("*")
    .eq("status", "cancelled")
    .not("paid_through", "is", null)
    .lte("paid_through", now);

  ensure(
    error,
    "No pudimos consultar las suscripciones Premium vencidas.",
  );

  return ((data ?? []) as StoreSubscriptionRow[]).map(
    mapStoreSubscription,
  );
}

export async function updateStoreSubscription(
  id: string,
  patch: Partial<Omit<StoreSubscription, "id" | "storeId" | "createdAt">>,
): Promise<StoreSubscription> {
  const { data, error } = await getClient()
    .from("store_subscriptions")
    .update(toStoreSubscriptionPatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensureUnique(
    error,
    "La tienda ya tiene otra suscripción vigente.",
    "No pudimos actualizar la suscripción.",
  );

  if (!data) throw new Error("Suscripción no encontrada");

  return mapStoreSubscription(data as StoreSubscriptionRow);
}
