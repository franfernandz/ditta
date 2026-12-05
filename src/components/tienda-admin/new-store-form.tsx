"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { THEMES, THEME_IDS, type ThemeId } from "@/lib/themes";
import { PROVINCES, STORE_CATEGORIES } from "@/lib/locations";
import { slugify } from "@/lib/utils";
import { ImageUploader } from "@/components/admin/image-uploader";

export function PlatformNewStoreForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    slug: "",
    profile: "",
    address: "",
    category: "",
    neighborhood: "",
    province: "",
    contact: "",
    whatsapp: "",
    email: "",
    photoUrl: "",
    themeId: "original" as ThemeId,
    ownerEmail: "",
    ownerPassword: "",
    ownerName: "",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slug = slugTouched ? slugify(form.slug) : slugify(form.name);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/tienda-admin/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, slug }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos crear la tienda.");
        return;
      }

      router.push("/tienda-admin");
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Crear tienda manualmente
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          La tienda se crea activa y lista para operar. Podés asociarle una
          cuenta de administración.
        </p>
      </div>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Tienda</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="n-name" className="label">
              Nombre
            </label>
            <input
              id="n-name"
              required
              className="input"
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="n-slug" className="label">
              URL pública
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3">
              <span className="text-sm text-neutral-500">Ditta/</span>
              <input
                id="n-slug"
                required
                className="w-full bg-transparent py-2.5 text-sm outline-none"
                value={slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setForm({ ...form, slug: event.target.value });
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="n-profile" className="label">
            Perfil
          </label>
          <textarea
            id="n-profile"
            rows={3}
            required
            className="input"
            value={form.profile}
            onChange={(event) =>
              setForm({ ...form, profile: event.target.value })
            }
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="n-address" className="label">
              Domicilio
            </label>
            <input
              id="n-address"
              required
              className="input"
              value={form.address}
              onChange={(event) =>
                setForm({ ...form, address: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="n-contact" className="label">
              Teléfono
            </label>
            <input
              id="n-contact"
              required
              className="input"
              value={form.contact}
              onChange={(event) =>
                setForm({ ...form, contact: event.target.value })
              }
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="n-category" className="label">
              Categoría
            </label>
            <select
              id="n-category"
              required
              className="input"
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
            >
              <option value="">Elegí una categoría</option>
              {STORE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="n-neighborhood" className="label">
              Barrio
            </label>
            <input
              id="n-neighborhood"
              required
              className="input"
              value={form.neighborhood}
              onChange={(event) =>
                setForm({ ...form, neighborhood: event.target.value })
              }
              placeholder="Palermo"
            />
          </div>
          <div>
            <label htmlFor="n-province" className="label">
              Provincia
            </label>
            <select
              id="n-province"
              required
              className="input"
              value={form.province}
              onChange={(event) =>
                setForm({ ...form, province: event.target.value })
              }
            >
              <option value="">Elegí una provincia</option>
              {PROVINCES.map((province) => (
                <option key={province.name} value={province.name}>
                  {province.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="n-whatsapp" className="label">
              WhatsApp
            </label>
            <input
              id="n-whatsapp"
              required
              className="input"
              value={form.whatsapp}
              onChange={(event) =>
                setForm({ ...form, whatsapp: event.target.value })
              }
              placeholder="5491155555555"
            />
          </div>
          <div>
            <label htmlFor="n-email" className="label">
              Email público
            </label>
            <input
              id="n-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <ImageUploader
              label="Foto de perfil"
              value={form.photoUrl}
              onChange={(value) => setForm({ ...form, photoUrl: value })}
            />
          </div>
          <div>
            <label htmlFor="n-theme" className="label">
              Tema
            </label>
            <select
              id="n-theme"
              className="input"
              value={form.themeId}
              onChange={(event) =>
                setForm({ ...form, themeId: event.target.value as ThemeId })
              }
            >
              {THEME_IDS.map((id) => (
                <option key={id} value={id}>
                  {THEMES[id].name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Cuenta de administración</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Opcional. Si la completás, la tienda puede ingresar con estas
          credenciales.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="n-owner-name" className="label">
              Nombre
            </label>
            <input
              id="n-owner-name"
              className="input"
              value={form.ownerName}
              onChange={(event) =>
                setForm({ ...form, ownerName: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="n-owner-email" className="label">
              Email
            </label>
            <input
              id="n-owner-email"
              type="email"
              className="input"
              value={form.ownerEmail}
              onChange={(event) =>
                setForm({ ...form, ownerEmail: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="n-owner-password" className="label">
              Contraseña
            </label>
            <input
              id="n-owner-password"
              type="password"
              minLength={6}
              className="input"
              value={form.ownerPassword}
              onChange={(event) =>
                setForm({ ...form, ownerPassword: event.target.value })
              }
            />
          </div>
        </div>
      </section>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => router.push("/tienda-admin")}
          className="btn-ghost"
        >
          Cancelar
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Crear tienda
        </button>
      </div>
    </form>
  );
}
