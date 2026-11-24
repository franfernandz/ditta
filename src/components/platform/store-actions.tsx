"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2, Pause } from "lucide-react";

export function StoreActions({
  storeId,
  status,
}: {
  storeId: string;
  status: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function update(next: "active" | "suspended" | "pending") {
    setLoading(next);
    setError(null);

    try {
      const response = await fetch(`/api/platform/stores/${storeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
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
      {status !== "active" ? (
        <button
          type="button"
          onClick={() => update("active")}
          disabled={loading !== null}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading === "active" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Aprobar
        </button>
      ) : null}
      {status !== "suspended" ? (
        <button
          type="button"
          onClick={() => update("suspended")}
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
