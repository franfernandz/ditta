"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Check,
  Landmark,
  Loader2,
  Lock,
  ShoppingBag,
  Tag,
  Wallet,
} from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import { formatARS } from "@/lib/currency";
import type { PaymentMethod } from "@/lib/types";

interface Props {
  storeSlug: string;
  storeName: string;
  deliveryNotes: string | null;
  mpConnected: boolean;
  transferAlias: string | null;
  transferDiscountPercent: number;
  demoMode: boolean;
}

export function CheckoutForm({
  storeSlug,
  storeName,
  deliveryNotes,
  mpConnected,
  transferAlias,
  transferDiscountPercent,
  demoMode,
}: Props) {
  const router = useRouter();
  const { items, totalCents, ready, clear } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<{
    code: string;
    discountCents: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const transferAvailable = Boolean(transferAlias?.trim());
  const mpAvailable = mpConnected || demoMode;
  const checkoutAvailable = mpAvailable || transferAvailable;
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() =>
    transferAvailable && !mpAvailable ? "transfer" : "mercadopago",
  );

  const subtotalCents = totalCents;
  const couponDiscountCents = Math.min(
    coupon?.discountCents ?? 0,
    subtotalCents,
  );
  const afterCouponCents = Math.max(0, subtotalCents - couponDiscountCents);
  const transferDiscountCents =
    paymentMethod === "transfer"
      ? Math.round(
          (afterCouponCents *
            Math.min(100, Math.max(0, transferDiscountPercent))) /
            100,
        )
      : 0;
  const payableCents = Math.max(0, afterCouponCents - transferDiscountCents);
  const requiresPayment = payableCents > 0;
  const hasAmountBeforePayment = afterCouponCents > 0;

  useEffect(() => {
    if (paymentMethod === "transfer" && !transferAvailable) {
      setPaymentMethod("mercadopago");
    } else if (paymentMethod === "mercadopago" && !mpAvailable && transferAvailable) {
      setPaymentMethod("transfer");
    }
  }, [paymentMethod, transferAvailable, mpAvailable]);

  const cartSignature = items
    .map((item) => `${item.productId}:${item.quantity}`)
    .join("|");

  useEffect(() => {
    setCoupon(null);
    setCouponMessage(null);
    setCouponError(null);
  }, [cartSignature]);

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) {
      setCouponError("Ingresá un código de cupón.");
      return;
    }

    setCheckingCoupon(true);
    setCouponError(null);
    setCouponMessage(null);

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug,
          code,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = (await response.json()) as {
        valid?: boolean;
        message?: string;
        discountCents?: number;
        coupon?: { code?: string };
      };

      if (!response.ok || !data.valid) {
        setCoupon(null);
        setCouponError(data.message ?? "El cupón no es válido.");
        return;
      }

      const appliedCode = data.coupon?.code ?? code.toUpperCase();
      setCoupon({
        code: appliedCode,
        discountCents: data.discountCents ?? 0,
      });
      setCouponInput(appliedCode);
      setCouponMessage(data.message ?? "Cupón aplicado.");
    } catch {
      setCouponError("Error de red al validar el cupón. Intentá de nuevo.");
    } finally {
      setCheckingCoupon(false);
    }
  }

  function removeCoupon() {
    setCoupon(null);
    setCouponMessage(null);
    setCouponError(null);
    setCouponInput("");
  }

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
          couponCode: coupon?.code ?? undefined,
          paymentMethod,
        }),
      });

      const data = (await response.json()) as {
        orderId?: string;
        initPoint?: string;
        demo?: boolean;
        free?: boolean;
        transfer?: boolean;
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

        {hasAmountBeforePayment && checkoutAvailable ? (
          <div className="mt-4">
            <p className="label">Medio de pago</p>
            <div className="space-y-2">
              {mpAvailable ? (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                    paymentMethod === "mercadopago"
                      ? "border-neutral-900 bg-neutral-50"
                      : "border-neutral-200 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="mercadopago"
                    checked={paymentMethod === "mercadopago"}
                    onChange={() => setPaymentMethod("mercadopago")}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Wallet className="h-4 w-4" />
                      Mercado Pago
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-500">
                      Pagás online con tarjeta o dinero en cuenta.
                    </span>
                  </span>
                </label>
              ) : null}

              {transferAvailable ? (
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                    paymentMethod === "transfer"
                      ? "border-neutral-900 bg-neutral-50"
                      : "border-neutral-200 bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value="transfer"
                    checked={paymentMethod === "transfer"}
                    onChange={() => setPaymentMethod("transfer")}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 font-medium">
                      <Landmark className="h-4 w-4" />
                      Transferencia bancaria
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-500">
                      {transferDiscountPercent > 0
                        ? `${transferDiscountPercent}% de descuento sobre el total.`
                        : "Transferencia directa a la tienda."}
                    </span>
                  </span>
                </label>
              ) : null}
            </div>

            {paymentMethod === "transfer" && transferAlias ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <p className="text-xs font-medium text-emerald-800">
                  Transferí {formatARS(payableCents)} al alias:
                </p>
                <p className="mt-1 break-all font-mono text-base font-semibold text-emerald-900">
                  {transferAlias}
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  Después confirmá el pedido. La tienda lo va a marcar como
                  pagado cuando reciba la transferencia.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50/60 p-3">
          <label htmlFor="coupon" className="label">
            Cupón de descuento
          </label>

          {coupon ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <Tag className="h-4 w-4" />
                {coupon.code}
              </span>
              <button
                type="button"
                onClick={removeCoupon}
                className="text-xs font-semibold text-neutral-500 underline"
              >
                Quitar
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                id="coupon"
                className="input"
                value={couponInput}
                onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                placeholder="Ej. BIENVENIDA10"
                autoComplete="off"
                disabled={checkingCoupon}
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={checkingCoupon}
                className="btn-ghost shrink-0 text-sm"
              >
                {checkingCoupon ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Aplicar"
                )}
              </button>
            </div>
          )}

          {couponMessage ? (
            <p className="mt-2 text-xs text-emerald-700">{couponMessage}</p>
          ) : null}
          {couponError ? (
            <p role="alert" className="mt-2 text-xs text-red-600">
              {couponError}
            </p>
          ) : null}
        </div>

        <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-neutral-600">Subtotal</span>
            <span>{formatARS(subtotalCents)}</span>
          </div>
          {couponDiscountCents > 0 ? (
            <div className="flex items-center justify-between text-sm text-emerald-700">
              <span>Descuento{coupon ? ` (${coupon.code})` : ""}</span>
              <span>- {formatARS(couponDiscountCents)}</span>
            </div>
          ) : null}
          {transferDiscountCents > 0 ? (
            <div className="flex items-center justify-between text-sm text-emerald-700">
              <span>
                Descuento por transferencia
                {transferDiscountPercent > 0
                  ? ` (${transferDiscountPercent}%)`
                  : ""}
              </span>
              <span>- {formatARS(transferDiscountCents)}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-neutral-600">Total</span>
            <span className="text-xl font-semibold">
              {formatARS(payableCents)}
            </span>
          </div>
        </div>

        {requiresPayment ? (
          <p className="mt-1 text-xs text-neutral-500">
            {paymentMethod === "transfer"
              ? "Precios en pesos argentinos. Transferencia directa a la tienda."
              : `Precios en pesos argentinos. El pago se procesa en Mercado Pago de ${storeName}.`}
          </p>
        ) : (
          <p className="mt-1 text-xs text-emerald-700">
            Pedido gratuito: se confirma sin pago.
          </p>
        )}

        {requiresPayment && !checkoutAvailable ? (
          <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            La tienda todavía no habilitó un medio de pago. Escribile para
            coordinar la compra.
          </p>
        ) : null}

        {requiresPayment &&
        paymentMethod === "mercadopago" &&
        demoMode &&
        !mpConnected ? (
          <p className="mt-4 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">
            Modo demostración: el pago con Mercado Pago se simula para probar el
            flujo completo.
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
          disabled={loading || (requiresPayment && !checkoutAvailable)}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Procesando…
            </>
          ) : requiresPayment ? (
            paymentMethod === "transfer" ? (
              <>
                <Landmark className="h-4 w-4" /> Confirmar pedido por transferencia
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> Pagar con Mercado Pago
              </>
            )
          ) : (
            <>
              <Check className="h-4 w-4" /> Confirmar pedido gratis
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
