import { listProducts, listStores } from "@/lib/data/db";
import {
  buildDirectoryItem,
  type StoreDirectoryItem,
} from "@/lib/store-directory";

/** Carga el directorio público: solo tiendas activas y sus productos visibles. */
export async function loadStoreDirectory(): Promise<StoreDirectoryItem[]> {
  const stores = (await listStores()).filter(
    (store) => store.status === "active",
  );

  return Promise.all(
    stores.map(async (store) =>
      buildDirectoryItem(store, await listProducts(store.id)),
    ),
  );
}
