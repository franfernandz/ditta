"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Crown, Loader2, Pause } from "lucide-react";

export function StoreActions({
  storeId,
  status,
  plan,
}: {
  storeId: string;
  status: string;
  plan: "trial" | "pro";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isPremium = plan === "pro";

  async function update(body: {
    status?: "active" | "suspended";
    plan?: "trial" | "pro";
  }) {
    setLoading(body.plan ?? body.status ?? null);
    setError(null);

    try {
      const response = await fetch(`/api/tienda-admin/stores/${storeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos actualizar la tienda.");
        return;
      }

      router.refresh();
    } catch {
      setError("Error de red.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isPremium}
        onClick={() => update({ plan: isPremium ? "trial" : "pro" })}
        disabled={loading !== null}
        title={
          isPremium
            ? "Quitar Premium: la tienda vuelve al período de prueba"
            : "Activar Premium sin suscripción (sorteos o cuentas bonificadas)"
        }
        className={
          isPremium
            ? "inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
            : "inline-flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
        }
      >
        {loading === "pro" || loading === "trial" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Crown
            className={
              isPremium ? "h-3.5 w-3.5 text-amber-300" : "h-3.5 w-3.5"
            }
          />
        )}
        <span
          aria-hidden="true"
          className={
            isPremium
              ? "relative h-4 w-7 rounded-full bg-emerald-400 transition"
              : "relative h-4 w-7 rounded-full bg-neutral-300 transition"
          }
        >
          <span
            className={
              isPremium
                ? "absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-white transition"
                : "absolute left-0.5 top-0.5 h-3 w-3 rounded-full bg-white transition"
            }
          />
        </span>
        {isPremium ? "Premium activo" : "Activar Premium"}
      </button>
      {status !== "active" ? (
        <button
          type="button"
          onClick={() => update({ status: "active" })}
          disabled={loading !== null}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading === "active" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Activar
        </button>
      ) : null}
      {status !== "suspended" ? (
        <button
          type="button"
          onClick={() => update({ status: "suspended" })}
          disabled={loading !== null}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
        >
          {loading === "suspended" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Pause className="h-3.5 w-3.5" />
          )}
          Suspender
        </button>
      ) : null}
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
