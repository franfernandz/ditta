import type { Product } from "@/lib/types";
import type { ProductInput } from "../inputs";
import {
  mapProduct,
  toProductInsert,
  toProductPatch,
  type ProductRow,
} from "../supabase-mappers";
import { ensure, getClient, isUuid } from "./client";

export async function listProducts(
  storeId: string,
  includeDrafts = false,
): Promise<Product[]> {
  let query = getClient()
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .order("name");

  if (!includeDrafts) query = query.eq("status", "active");

  const { data, error } = await query;
  ensure(error, "No pudimos leer el catálogo.");
  return ((data ?? []) as ProductRow[]).map(mapProduct);
}

export async function getProduct(id: string): Promise<Product | null> {
  if (!isUuid(id)) return null;

  const { data, error } = await getClient()
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  ensure(error, "No pudimos leer el producto.");
  return data ? mapProduct(data as ProductRow) : null;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { data, error } = await getClient()
    .from("products")
    .insert(toProductInsert(input))
    .select("*")
    .single();

  ensure(error, "No pudimos crear el producto.");
  return mapProduct(data as ProductRow);
}

export async function updateProduct(
  id: string,
  patch: Partial<Omit<Product, "id" | "createdAt">>,
): Promise<Product> {
  if (!isUuid(id)) throw new Error("Producto no encontrado");

  const { data, error } = await getClient()
    .from("products")
    .update(toProductPatch(patch))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  ensure(error, "No pudimos actualizar el producto.");
  if (!data) throw new Error("Producto no encontrado");
  return mapProduct(data as ProductRow);
}

export async function archiveProduct(id: string): Promise<Product> {
  return updateProduct(id, { status: "archived" });
}
