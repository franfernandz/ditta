"use client";

import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/store/cart-context";

export function CartButton() {
  const { count, open, ready } = useCart();

  return (
    <button
      type="button"
      onClick={open}
      className="relative inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50"
      aria-label={`Abrir carrito${ready && count > 0 ? `, ${count} artículos` : ""}`}
    >
      <ShoppingBag className="h-4 w-4" />
      <span className="hidden sm:inline">Carrito</span>
      {ready && count > 0 ? (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1 text-xs font-semibold text-white">
          {count}
        </span>
      ) : null}
    </button>
  );
}
