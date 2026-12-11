import type { CartItem } from "@/lib/types";

export function cartItemKey(productId: string, slotStart?: string | null): string {
  return slotStart ? `${productId}::${slotStart}` : productId;
}

export function addCartItem(items: CartItem[], next: CartItem): CartItem[] {
  const key = cartItemKey(next.productId, next.slotLabel);
  const existing = items.find(
    (item) => cartItemKey(item.productId, item.slotLabel) === key,
  );

  if (!existing) return [...items, next];

  // Un producto digital se compra una sola vez por pedido.
  if (next.type === "digital") return items;

  return items.map((item) =>
    cartItemKey(item.productId, item.slotLabel) === key
      ? { ...item, quantity: item.quantity + next.quantity }
      : item,
  );
}

export function updateCartQuantity(
  items: CartItem[],
  productId: string,
  slotLabel: string | null,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) {
    return removeCartItem(items, productId, slotLabel);
  }

  return items.map((item) =>
    cartItemKey(item.productId, item.slotLabel) ===
    cartItemKey(productId, slotLabel)
      ? { ...item, quantity: item.type === "digital" ? 1 : quantity }
      : item,
  );
}

export function removeCartItem(
  items: CartItem[],
  productId: string,
  slotLabel: string | null,
): CartItem[] {
  return items.filter(
    (item) =>
      cartItemKey(item.productId, item.slotLabel) !==
      cartItemKey(productId, slotLabel),
  );
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function cartTotalCents(items: CartItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.priceCents * item.quantity,
    0,
  );
}
