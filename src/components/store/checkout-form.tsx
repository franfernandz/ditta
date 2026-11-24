"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Lock, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { formatARS } from "@/lib/currency";

interface Props {
  storeSlug: string;
  storeName: string;
  deliveryNotes: string | null;
  checkoutAvailable: boolean;
  demoMode: boolean;
}

export function CheckoutForm({
  storeSlug,
  storeName,
  deliveryNotes,
  checkoutAvailable,
  demoMode,
}: Props) {
  const router = useRouter();
  const { items, totalCents, ready, clear } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Tu carrito está vacío.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug,
          customer: { name, email, phone, deliveryNotes: notes },
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            slotStart: item.slotStart ?? undefined,
            slotEnd: item.slotEnd ?? undefined,
            slotLabel: item.slotLabel ?? undefined,
          })),
        }),
      });

      const data = (await response.json()) as {
        orderId?: string;
        initPoint?: string;
        demo?: boolean;
        error?: string;
      };

      if (!response.ok || !data.orderId) {
        setError(data.error ?? "No pudimos iniciar el pago.");
        return;
      }

      clear();

      if (data.initPoint) {
        window.location.href = data.initPoint;
        return;
      }

      router.push(`/${storeSlug}/order/${data.orderId}`);
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (!ready) {
    return (
      <p className="flex items-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando carrito…
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <div className="card p-8 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-neutral-300" />
        <h2 className="mt-3 text-lg font-semibold">Tu carrito está vacío</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Agregá productos o reservá un turno para continuar.
        </p>
        <Link href={`/${storeSlug}`} className="btn-ghost mt-4">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="card p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Tus datos</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Comprás como invitado: no necesitás crear una cuenta.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="name" className="label">
              Nombre y apellido
            </label>
            <input
              id="name"
              required
              autoComplete="name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="label">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="phone" className="label">
                Teléfono
              </label>
              <input
                id="phone"
                type="tel"
                required
                autoComplete="tel"
                className="input"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="notes" className="label">
              Notas para la tienda (opcional)
            </label>
            <textarea
              id="notes"
              rows={3}
              className="input"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Dirección de entrega, horario preferido o comentarios."
            />
          </div>
        </div>

        {deliveryNotes ? (
          <div className="mt-5 rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            <p className="font-medium text-neutral-800">Entrega</p>
            <p className="mt-0.5">{deliveryNotes}</p>
          </div>
        ) : null}
      </div>

      <aside className="card h-fit p-5 sm:p-6">
        <h2 className="text-lg font-semibold">Resumen</h2>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li
              key={`${item.productId}-${item.slotLabel ?? "no-slot"}`}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {item.name} × {item.quantity}
                </p>
                {item.slotLabel ? (
                  <p className="text-xs text-neutral-500">
                    Turno: {item.slotLabel}
                  </p>
                ) : null}
              </div>
              <span className="shrink-0">
                {formatARS(item.priceCents * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm text-neutral-600">Total</span>
          <span className="text-xl font-semibold">{formatARS(totalCents)}</span>
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          Precios en pesos argentinos. El pago se procesa en Mercado Pago de{" "}
          {storeName}.
        </p>

        {!checkoutAvailable ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            La tienda todavía no conectó su cuenta de Mercado Pago. Escribile
            para coordinar la compra.
          </p>
        ) : null}

        {demoMode && checkoutAvailable ? (
          <p className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">
            Modo demostración: si la tienda no conectó Mercado Pago, el pago se
            simula para probar el flujo completo.
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn-primary mt-5 w-full"
          disabled={loading || !checkoutAvailable}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Procesando…
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" /> Pagar con Mercado Pago
            </>
          )}
        </button>
        <Link
          href={`/${storeSlug}`}
          className="mt-3 block text-center text-sm text-neutral-600 underline"
        >
          Seguir comprando
        </Link>
      </aside>
    </form>
  );
}
