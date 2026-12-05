"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, Pause, Sparkles } from "lucide-react";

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

  async function update(body: { status?: "active" | "suspended"; plan?: "trial" | "pro" }) {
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
      {plan === "trial" ? (
        <button
          type="button"
          onClick={() => update({ plan: "pro" })}
          disabled={loading !== null}
          className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
        >
          {loading === "pro" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          Pasar a Pro
        </button>
      ) : (
        <button
          type="button"
          onClick={() => update({ plan: "trial" })}
          disabled={loading !== null}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
        >
          {loading === "trial" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : null}
          Volver a trial
        </button>
      )}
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
