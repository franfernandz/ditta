"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, RefreshCw, Wallet } from "lucide-react";

export function OrderActions({
  orderId,
  demoMode,
  mpConnected,
}: {
  orderId: string;
  demoMode: boolean;
  mpConnected: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"demo" | "sync" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "demo" | "sync") {
    setError(null);
    setLoading(kind);

    try {
      const path =
        kind === "demo"
          ? `/api/orders/${orderId}/pay`
          : `/api/orders/${orderId}/sync`;
      const response = await fetch(path, { method: "POST" });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos actualizar el pedido.");
        return;
      }

      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mt-5 space-y-2">
      {demoMode ? (
        <button
          type="button"
          onClick={() => run("demo")}
          className="btn-primary w-full"
          disabled={loading !== null}
        >
          {loading === "demo" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wallet className="h-4 w-4" />
          )}
          Simular pago (demo)
        </button>
      ) : null}

      {mpConnected ? (
        <button
          type="button"
          onClick={() => run("sync")}
          className="btn-ghost w-full"
          disabled={loading !== null}
        >
          {loading === "sync" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Actualizar estado del pago
        </button>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
