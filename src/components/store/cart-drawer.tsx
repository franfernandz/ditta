"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { formatARS } from "@/lib/currency";

export function CartDrawer({ storeSlug }: { storeSlug: string }) {
  const { items, isOpen, close, totalCents, setQuantity, remove } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar carrito"
        onClick={close}
        className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="text-base font-semibold">Tu carrito</h2>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-10 w-10 text-neutral-300" />
              <p className="mt-3 font-medium">Tu carrito está vacío</p>
              <p className="mt-1 text-sm text-neutral-500">
                Agregá productos o reservá un turno para empezar.
              </p>
              <button type="button" onClick={close} className="btn-ghost mt-4">
                Seguir comprando
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => {
                const isDigital = item.type === "digital";
                return (
                  <li
                    key={`${item.productId}-${item.slotLabel ?? "no-slot"}`}
                    className="rounded-2xl border border-neutral-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        {item.slotLabel ? (
                          <p className="mt-0.5 text-xs text-neutral-500">
                            Turno: {item.slotLabel}
                          </p>
                        ) : null}
                        {isDigital ? (
                          <p className="mt-0.5 text-xs text-violet-700">
                            Producto digital · 1 archivo
                          </p>
                        ) : null}
                        <p className="mt-1 text-sm text-neutral-600">
                          {formatARS(item.priceCents)} c/u
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => remove(item.productId, item.slotLabel)}
                        className="rounded-lg p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Quitar ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      {isDigital ? (
                        <span className="text-xs text-neutral-500">
                          Un archivo por producto
                        </span>
                      ) : (
                        <div className="flex items-center rounded-xl border border-neutral-200">
                          <button
                            type="button"
                            className="p-2 text-neutral-600 hover:bg-neutral-50"
                            aria-label={`Restar una unidad de ${item.name}`}
                            onClick={() =>
                              setQuantity(
                                item.productId,
                                item.slotLabel,
                                item.quantity - 1,
                              )
                            }
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-9 text-center text-sm font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="p-2 text-neutral-600 hover:bg-neutral-50"
                            aria-label={`Sumar una unidad de ${item.name}`}
                            onClick={() =>
                              setQuantity(
                                item.productId,
                                item.slotLabel,
                                item.quantity + 1,
                              )
                            }
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                      <p className="text-sm font-semibold">
                        {formatARS(item.priceCents * item.quantity)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <footer className="border-t border-neutral-200 px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-neutral-600">Subtotal</span>
              <span className="text-lg font-semibold">{formatARS(totalCents)}</span>
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              El pago se completa en Mercado Pago de la tienda.
            </p>
            <Link
              href={`/${storeSlug}/checkout`}
              onClick={close}
              className="btn-primary mt-4 w-full"
            >
              Ir al checkout
            </Link>
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
