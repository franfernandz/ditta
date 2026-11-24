"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { THEMES, THEME_IDS, type ThemeId, themeStyle } from "@/lib/themes";

export function ThemeSelector({ currentThemeId }: { currentThemeId: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<ThemeId>(
    (THEME_IDS as readonly string[]).includes(currentThemeId)
      ? (currentThemeId as ThemeId)
      : "original",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const theme = THEMES[selected];

  async function apply() {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ themeId: selected }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos aplicar el tema.");
        return;
      }

      setMessage(`Tema ${theme.name} aplicado.`);
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight">Tema</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Elegí una de las 9 combinaciones de color y tipografía. Se aplica a
          toda la tienda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {THEME_IDS.map((id) => {
            const option = THEMES[id];
            const active = selected === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(id)}
                className={
                  active
                    ? "overflow-hidden rounded-2xl border-2 border-neutral-900 bg-white text-left"
                    : "overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left transition hover:border-neutral-400"
                }
                aria-pressed={active}
              >
                <div
                  className="h-16"
                  style={{
                    background: `linear-gradient(135deg, ${option.colors[0]}, ${option.colors[1]})`,
                  }}
                />
                <div className="p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{option.name}</p>
                    {currentThemeId === id ? (
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] text-neutral-600">
                        Actual
                      </span>
                    ) : null}
                    {active && currentThemeId !== id ? (
                      <Check className="h-4 w-4 text-neutral-900" />
                    ) : null}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-neutral-500">
                    {option.fonts.join(" · ")}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="h-fit">
          <div className="card overflow-hidden">
            <div className="border-b border-neutral-200 px-4 py-3">
              <p className="text-sm font-semibold">Previsualización</p>
            </div>
            <div style={themeStyle(theme)} className="bg-white p-4 font-body">
              <div className="theme-secondary rounded-xl p-4">
                <p className="font-heading text-xl font-semibold">Tu tienda</p>
                <p className="mt-1 text-sm opacity-80">
                  Así se ve el encabezado con el tema {theme.name}.
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-neutral-200 p-3">
                  <div className="h-12 rounded-lg bg-neutral-100" />
                  <p className="mt-2 font-heading text-sm font-semibold">
                    Producto
                  </p>
                  <p className="text-xs text-neutral-500">$ 8.500</p>
                </div>
                <div className="rounded-xl border border-neutral-200 p-3">
                  <div className="h-12 rounded-lg bg-neutral-100" />
                  <p className="mt-2 font-heading text-sm font-semibold">
                    Servicio
                  </p>
                  <p className="text-xs text-neutral-500">$ 12.000</p>
                </div>
              </div>
              <button
                type="button"
                className="theme-primary mt-3 w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                Agregar al carrito
              </button>
            </div>
          </div>

          {message ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {message}
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={apply}
            disabled={saving || selected === currentThemeId}
            className="btn-primary mt-4 w-full"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {selected === currentThemeId ? "Tema aplicado" : `Aplicar tema ${theme.name}`}
          </button>
        </div>
      </div>
    </div>
  );
}
