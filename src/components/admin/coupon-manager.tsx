"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Power, Tag } from "lucide-react";
import {
  couponStatus,
  describeCouponDiscount,
} from "@/lib/coupons";
import { formatStoreDate } from "@/lib/dates";
import type { Coupon } from "@/lib/types";

const STATUS_META = {
  active: { label: "Activo", className: "bg-emerald-50 text-emerald-700" },
  inactive: { label: "Inactivo", className: "bg-neutral-100 text-neutral-600" },
  expired: { label: "Vencido", className: "bg-amber-50 text-amber-700" },
  exhausted: { label: "Agotado", className: "bg-red-50 text-red-700" },
} as const;

export function CouponManager({
  coupons,
  productNames,
}: {
  coupons: Coupon[];
  productNames: Record<string, string>;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(coupon: Coupon) {
    setBusyId(coupon.id);
    setError(null);

    try {
      const response = await fetch(`/api/coupons/${coupon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !coupon.active }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos actualizar el cupón.");
        return;
      }

      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setBusyId(null);
    }
  }

  if (coupons.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Tag className="mx-auto h-10 w-10 text-neutral-300" />
        <h2 className="mt-3 text-lg font-semibold">Todavía no hay cupones</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Pedile al asistente que cree uno. Por ejemplo: “Crear cupón BIENVENIDA
          15% toda la tienda”.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="card divide-y divide-neutral-200">
        {coupons.map((coupon) => {
          const status = couponStatus(coupon);
          const meta = STATUS_META[status];
          const scope =
            coupon.scope === "store"
              ? "Toda la tienda"
              : coupon.productIds
                  .map((id) => productNames[id] ?? "Ítem eliminado")
                  .join(", ");

          return (
            <div
              key={coupon.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Tag className="h-4 w-4 text-neutral-400" />
                    {coupon.code}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">
                    {describeCouponDiscount(coupon)}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm text-neutral-600">{scope}</p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {coupon.expiresAt
                    ? `Vence el ${formatStoreDate(coupon.expiresAt)}`
                    : "Sin vencimiento"}{" "}
                  ·{" "}
                  {coupon.maxUses !== null
                    ? `${coupon.usedCount}/${coupon.maxUses} usos`
                    : `${coupon.usedCount} usos`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggle(coupon)}
                disabled={busyId === coupon.id}
                className="btn-ghost shrink-0 text-xs"
              >
                {busyId === coupon.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Power className="h-4 w-4" />
                )}
                {coupon.active ? "Desactivar" : "Reactivar"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
