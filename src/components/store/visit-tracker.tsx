"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

function visitorId(): string {
  const key = "ditta-visitor";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created =
      globalThis.crypto?.randomUUID?.() ??
      `visitor-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return `visitor-${Date.now()}`;
  }
}

export function VisitTracker({ storeId }: { storeId: string }) {
  const pathname = usePathname();

  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storeId,
        sessionId: visitorId(),
        path: pathname,
      }),
      signal: controller.signal,
    }).catch(() => {
      // analytics must never break the storefront
    });

    return () => controller.abort();
  }, [storeId, pathname]);

  return null;
}
