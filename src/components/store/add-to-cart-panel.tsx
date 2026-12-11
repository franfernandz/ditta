"use client";

import { useState } from "react";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { DateTimePicker } from "@/components/store/date-time-picker";
import { formatStoreDate } from "@/lib/dates";
import type { AvailableSlot } from "@/lib/slots";
import type { Product } from "@/lib/types";

export function AddToCartPanel({ product }: { product: Product }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [slot, setSlot] = useState<AvailableSlot | null>(null);
  const [added, setAdded] = useState(false);

  const needsSlot = product.type === "service" && product.calendarEnabled;
  const isDigital = product.type === "digital";
  const soldOut = !isDigital && product.stock <= 0;
  const canAdd = !soldOut && (!needsSlot || Boolean(slot));

  function onAdd() {
    if (!canAdd) return;

    add({
      productId: product.id,
      name: product.name,
      priceCents: product.priceCents,
      quantity: isDigital ? 1 : quantity,
      type: product.type,
      calendarEnabled: product.calendarEnabled,
      reservationId: null,
      slotLabel: slot ? `${formatStoreDate(slot.start)} ${slot.label}` : null,
      slotStart: slot?.start ?? null,
      slotEnd: slot?.end ?? null,
    });

    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="space-y-4">
      {needsSlot ? (
        <DateTimePicker
          productId={product.id}
          durationMinutes={product.durationMinutes}
          onSelect={setSlot}
        />
      ) : null}

      <div className="flex items-center gap-3">
        {isDigital ? (
          <span className="rounded-xl border border-neutral-200 px-3 py-2.5 text-sm text-neutral-600">
            1 archivo
          </span>
        ) : (
          <div className="flex items-center rounded-xl border border-neutral-200">
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="p-2.5 text-neutral-600 hover:bg-neutral-50"
              aria-label="Restar una unidad"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuantity((value) => Math.min(product.stock || 1, value + 1))
              }
              className="p-2.5 text-neutral-600 hover:bg-neutral-50"
              aria-label="Sumar una unidad"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={onAdd}
          disabled={!canAdd}
          className="btn-primary flex-1"
        >
          {added ? (
            <>
              <Check className="h-4 w-4" /> Agregado al carrito
            </>
          ) : soldOut ? (
            "Sin stock"
          ) : needsSlot && !slot ? (
            "Elegí un horario"
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" /> Agregar al carrito
            </>
          )}
        </button>
      </div>

      {needsSlot && !slot && !soldOut ? (
        <p className="text-xs text-neutral-500">
          Este servicio requiere fecha y hora antes de continuar.
        </p>
      ) : null}

      {isDigital ? (
        <p className="text-xs text-neutral-500">
          El enlace de descarga aparece en tu pedido cuando se confirma el pago.
        </p>
      ) : null}
    </div>
  );
}
