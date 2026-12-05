import type { Order, Product, Store } from "@/lib/types";

/** Límites del período de prueba gratuito. */
export const TRIAL_PRODUCT_LIMIT = 3;
export const TRIAL_SALES_LIMIT = 5;

/** Precio de Ditta Pro en pesos argentinos. */
export const DITTA_PRO_MONTHLY_ARS = 10_000;
export const DITTA_PRO_YEARLY_ARS = 100_000;
export const DITTA_PRO_MONTHLY_CENTS = DITTA_PRO_MONTHLY_ARS * 100;
export const DITTA_PRO_YEARLY_CENTS = DITTA_PRO_YEARLY_ARS * 100;

export const TRIAL_PRODUCT_LIMIT_MESSAGE = `El período de prueba permite hasta ${TRIAL_PRODUCT_LIMIT} productos. Pasá a Ditta Pro para sumar más.`;
export const TRIAL_SALES_LIMIT_MESSAGE = `El período de prueba permite hasta ${TRIAL_SALES_LIMIT} ventas. Pasá a Ditta Pro para seguir vendiendo.`;

export function isProPlan(store: Pick<Store, "plan">): boolean {
  return store.plan === "pro";
}

/** Los ítems archivados no consumen la cuota del período de prueba. */
export function countTrialProducts(products: Product[]): number {
  return products.filter((product) => product.status !== "archived").length;
}

/** Cuenta ventas cerradas y pedidos pendientes para no superar el límite. */
export function countTrialSales(orders: Order[]): number {
  return orders.filter(
    (order) => order.status === "paid" || order.status === "pending_payment",
  ).length;
}

export function canAddProduct(
  store: Pick<Store, "plan">,
  products: Product[],
): boolean {
  return (
    isProPlan(store) || countTrialProducts(products) < TRIAL_PRODUCT_LIMIT
  );
}

export function canSell(
  store: Pick<Store, "plan">,
  orders: Order[],
): boolean {
  return isProPlan(store) || countTrialSales(orders) < TRIAL_SALES_LIMIT;
}

export function remainingProducts(
  store: Pick<Store, "plan">,
  products: Product[],
): number {
  if (isProPlan(store)) return Number.POSITIVE_INFINITY;
  return Math.max(0, TRIAL_PRODUCT_LIMIT - countTrialProducts(products));
}

export function remainingSales(
  store: Pick<Store, "plan">,
  orders: Order[],
): number {
  if (isProPlan(store)) return Number.POSITIVE_INFINITY;
  return Math.max(0, TRIAL_SALES_LIMIT - countTrialSales(orders));
}
