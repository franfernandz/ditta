"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Loader2, Unplug } from "lucide-react";

interface Props {
  initial: {
    name: string;
    slug: string;
    profile: string;
    photoUrl: string;
    address: string;
    contact: string;
    whatsapp: string;
    email: string;
    deliveryNotes: string;
    mpConnected: boolean;
    instagramConnected: boolean;
  };
}

export function SettingsForm({ initial }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [mpToken, setMpToken] = useState("");
  const [igToken, setIgToken] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function patch(body: Record<string, unknown>, successMessage: string) {
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/store", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos guardar los cambios.");
        return false;
      }

      setMessage(successMessage);
      router.refresh();
      return true;
    } catch {
      setError("Error de red. Intentá de nuevo.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    const body: Record<string, unknown> = {
      name: form.name,
      slug: form.slug,
      profile: form.profile,
      photoUrl: form.photoUrl,
      address: form.address,
      contact: form.contact,
      whatsapp: form.whatsapp,
      email: form.email,
      deliveryNotes: form.deliveryNotes,
    };

    if (mpToken.trim()) body.mpAccessToken = mpToken.trim();
    if (igToken.trim()) body.instagramToken = igToken.trim();

    const ok = await patch(body, "Cambios guardados.");
    if (ok) {
      setMpToken("");
      setIgToken("");
      setForm((current) => ({
        ...current,
        mpConnected: current.mpConnected || Boolean(mpToken.trim()),
        instagramConnected:
          current.instagramConnected || Boolean(igToken.trim()),
      }));
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Configurá la identidad, el contacto y las integraciones de tu tienda.
        </p>
      </div>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Identidad</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-name" className="label">
              Nombre
            </label>
            <input
              id="s-name"
              required
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="s-slug" className="label">
              URL pública
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3">
              <span className="text-sm text-neutral-500">Ditta/</span>
              <input
                id="s-slug"
                required
                className="w-full bg-transparent py-2.5 text-sm outline-none"
                value={form.slug}
                onChange={(event) =>
                  setForm({ ...form, slug: event.target.value })
                }
              />
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="s-profile" className="label">
            Perfil
          </label>
          <textarea
            id="s-profile"
            rows={3}
            className="input"
            value={form.profile}
            onChange={(event) =>
              setForm({ ...form, profile: event.target.value })
            }
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-photo" className="label">
              Foto de perfil (URL)
            </label>
            <input
              id="s-photo"
              type="url"
              className="input"
              value={form.photoUrl}
              onChange={(event) =>
                setForm({ ...form, photoUrl: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="s-address" className="label">
              Domicilio
            </label>
            <input
              id="s-address"
              required
              className="input"
              value={form.address}
              onChange={(event) =>
                setForm({ ...form, address: event.target.value })
              }
            />
          </div>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Contacto y entrega</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-contact" className="label">
              Teléfono de contacto
            </label>
            <input
              id="s-contact"
              required
              className="input"
              value={form.contact}
              onChange={(event) =>
                setForm({ ...form, contact: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="s-whatsapp" className="label">
              WhatsApp (obligatorio)
            </label>
            <input
              id="s-whatsapp"
              required
              className="input"
              value={form.whatsapp}
              onChange={(event) =>
                setForm({ ...form, whatsapp: event.target.value })
              }
            />
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-email" className="label">
              Email público (opcional)
            </label>
            <input
              id="s-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="s-delivery" className="label">
              Texto de entrega
            </label>
            <input
              id="s-delivery"
              className="input"
              value={form.deliveryNotes}
              onChange={(event) =>
                setForm({ ...form, deliveryNotes: event.target.value })
              }
              placeholder="Envíos a todo el país o retiro en el local."
            />
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Mercado Pago</h2>
          {form.mpConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Conectado
            </span>
          ) : (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
              Sin conectar
            </span>
          )}
        </div>
        <p className="mt-2 text-sm text-neutral-600">
          Cada tienda cobra en su propia cuenta y absorbe las comisiones de
          Mercado Pago. Ditta no cobra comisiones por venta.
        </p>
        <div className="mt-4">
          <label htmlFor="s-mp" className="label">
            Access token de Mercado Pago
          </label>
          <input
            id="s-mp"
            type="password"
            className="input"
            value={mpToken}
            onChange={(event) => setMpToken(event.target.value)}
            placeholder={
              form.mpConnected
                ? "Ya conectado. Ingresá uno nuevo para reemplazarlo."
                : "APP_USR-…"
            }
            autoComplete="off"
          />
        </div>
        {form.mpConnected ? (
          <button
            type="button"
            onClick={() =>
              patch({ mpAccessToken: null }, "Mercado Pago desconectado.").then(
                (ok) => {
                  if (ok) setForm((current) => ({ ...current, mpConnected: false }));
                },
              )
            }
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-red-600 underline"
          >
            <Unplug className="h-4 w-4" />
            Desconectar Mercado Pago
          </button>
        ) : null}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Instagram</h2>
          {form.instagramConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Conectado
            </span>
          ) : (
            <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600">
              No configurado
            </span>
          )}
        </div>
        <p className="mt-2 text-sm text-neutral-600">
          Con un token de Instagram Basic Display se muestran las últimas 9
          publicaciones. Si falla la conexión, la tienda sigue funcionando.
        </p>
        <div className="mt-4">
          <label htmlFor="s-ig" className="label">
            Token de Instagram
          </label>
          <input
            id="s-ig"
            type="password"
            className="input"
            value={igToken}
            onChange={(event) => setIgToken(event.target.value)}
            placeholder={
              form.instagramConnected
                ? "Ya conectado. Ingresá uno nuevo para reemplazarlo."
                : "IGQVJ…"
            }
            autoComplete="off"
          />
        </div>
        {form.instagramConnected ? (
          <button
            type="button"
            onClick={() =>
              patch({ instagramToken: null }, "Instagram desconectado.").then(
                (ok) => {
                  if (ok)
                    setForm((current) => ({
                      ...current,
                      instagramConnected: false,
                    }));
                },
              )
            }
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-red-600 underline"
          >
            <Unplug className="h-4 w-4" />
            Desconectar Instagram
          </button>
        ) : null}
      </section>

      {message ? (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Guardar cambios
        </button>
      </div>
    </form>
  );
}
