"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      className={
        compact
          ? "rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
          : "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-100"
      }
      aria-label="Cerrar sesión"
    >
      <LogOut className="h-4 w-4" />
      {compact ? null : "Cerrar sesión"}
    </button>
  );
}
