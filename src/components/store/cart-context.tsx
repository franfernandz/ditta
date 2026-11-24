"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/lib/types";
import {
  addCartItem,
  cartCount,
  cartItemKey,
  cartTotalCents,
  removeCartItem,
  updateCartQuantity,
} from "@/lib/cart";

interface CartContextValue {
  items: CartItem[];
  count: number;
  totalCents: number;
  ready: boolean;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (item: CartItem) => void;
  setQuantity: (
    productId: string,
    slotLabel: string | null,
    quantity: number,
  ) => void;
  remove: (productId: string, slotLabel: string | null) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  storeId,
  children,
}: {
  storeId: string;
  children: React.ReactNode;
}) {
  const storageKey = `ditta-cart-${storeId}`;
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore malformed storage
    } finally {
      setReady(true);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // storage might be unavailable
    }
  }, [items, ready, storageKey]);

  const add = useCallback((item: CartItem) => {
    setItems((current) => addCartItem(current, item));
    setIsOpen(true);
  }, []);

  const setQuantity = useCallback(
    (productId: string, slotLabel: string | null, quantity: number) => {
      setItems((current) =>
        updateCartQuantity(current, productId, slotLabel, quantity),
      );
    },
    [],
  );

  const remove = useCallback(
    (productId: string, slotLabel: string | null) => {
      setItems((current) => removeCartItem(current, productId, slotLabel));
    },
    [],
  );

  const clear = useCallback(() => setItems([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: cartCount(items),
      totalCents: cartTotalCents(items),
      ready,
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      add,
      setQuantity,
      remove,
      clear,
    }),
    [items, ready, isOpen, add, setQuantity, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de CartProvider");
  }
  return context;
}

export { cartItemKey };
