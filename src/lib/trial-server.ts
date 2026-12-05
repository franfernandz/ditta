import {
  getStoreById,
  listOrders,
  listProducts,
} from "@/lib/data/db";
import {
  canAddProduct,
  canSell,
  TRIAL_PRODUCT_LIMIT_MESSAGE,
  TRIAL_SALES_LIMIT_MESSAGE,
} from "@/lib/plan";
import type { Store } from "@/lib/types";

export class TrialLimitError extends Error {
  readonly status = 403;

  constructor(message: string) {
    super(message);
    this.name = "TrialLimitError";
  }
}

export function isTrialLimitError(error: unknown): error is TrialLimitError {
  return error instanceof TrialLimitError;
}

export async function assertCanAddProduct(storeId: string): Promise<Store> {
  const store = await getStoreById(storeId);
  if (!store) throw new Error("Tienda no encontrada.");

  const products = await listProducts(storeId, true);
  if (!canAddProduct(store, products)) {
    throw new TrialLimitError(TRIAL_PRODUCT_LIMIT_MESSAGE);
  }

  return store;
}

export async function assertCanSell(storeId: string): Promise<Store> {
  const store = await getStoreById(storeId);
  if (!store) throw new Error("Tienda no encontrada.");

  const orders = await listOrders(storeId);
  if (!canSell(store, orders)) {
    throw new TrialLimitError(TRIAL_SALES_LIMIT_MESSAGE);
  }

  return store;
}
