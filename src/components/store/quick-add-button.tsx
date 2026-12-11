"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/components/store/cart-context";
import type { Product } from "@/lib/types";

export function QuickAddButton({ product }: { product: Product }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const soldOut = product.type !== "digital" && product.stock <= 0;

  function onClick() {
    add({
      productId: product.id,
      name: product.name,
      priceCents: product.priceCents,
      quantity: 1,
      type: product.type,
      calendarEnabled: product.calendarEnabled,
      reservationId: null,
      slotLabel: null,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={soldOut}
      className="btn-primary w-full"
      aria-label={`Agregar ${product.name} al carrito`}
    >
      {added ? (
        <>
          <Check className="h-4 w-4" /> Agregado
        </>
      ) : soldOut ? (
        "Sin stock"
      ) : (
        <>
          <Plus className="h-4 w-4" /> Agregar
        </>
      )}
    </button>
  );
}
