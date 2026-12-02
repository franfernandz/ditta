import type { Store } from "@/lib/types";
import type { StoreInput } from "../inputs";
import { mapStore, toStoreInsert, toStorePatch, type StoreRow } from "../supabase-mappers";
import { ensure, ensureUnique, getClient, isUuid } from "./client";

export async function listStores(): Promise<Store[]> {
  const { data, error } = await getClient()
    .from("stores")
    .select("*")
    .order("name");

  ensure(error, "No pudimos leer las tiendas.");
  return ((data ?? []) as StoreRow[]).map(mapStore);
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const { data, error } = await getClient()
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  ensure(error, "No pudimos leer la tienda.");
  return data ? mapStore(data as StoreRow) : null;
}

export async function getStoreById(id: string): Promise<Store | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await getClient()
    .from("stores")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer la tienda.");
  return data ? mapStore(data as StoreRow) : null;
}

export async function createStore(input: StoreInput): Promise<Store> {
  const { data, error } = await getClient()
    .from("stores")
    .insert(toStoreInsert(input))
    .select("*")
    .single();

  ensureUnique(
    error,
    "El slug ya está en uso. Elegí otro.",
    "No pudimos crear la tienda.",
  );

  return mapStore(data as StoreRow);
}

export async function updateStore(
  id: string,
  patch: Partial<Omit<Store, "id" | "createdAt">>,
): Promise<Store> {
  const { data, error } = await getClient()
    .from("stores")
    .update(toStorePatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensureUnique(
    error,
    "El slug ya está en uso. Elegí otro.",
    "No pudimos actualizar la tienda.",
  );

  if (!data) throw new Error("Tienda no encontrada");
  return mapStore(data as StoreRow);
}
