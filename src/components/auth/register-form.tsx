"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { QUICK_PRODUCTS_HELP, parseQuickProducts } from "@/lib/product-input";
import { PROVINCES, STORE_CATEGORIES } from "@/lib/locations";
import { slugify } from "@/lib/utils";
import { ImageUploader } from "@/components/admin/image-uploader";

interface FormState {
  ownerName: string;
  email: string;
  password: string;
  storeName: string;
  slug: string;
  profile: string;
  address: string;
  category: string;
  neighborhood: string;
  province: string;
  contact: string;
  whatsapp: string;
  contactEmail: string;
  photoUrl: string;
  deliveryNotes: string;
  products: string;
}

const initialState: FormState = {
  ownerName: "",
  email: "",
  password: "",
  storeName: "",
  slug: "",
  profile: "",
  address: "",
  category: "",
  neighborhood: "",
  province: "",
  contact: "",
  whatsapp: "",
  contactEmail: "",
  photoUrl: "",
  deliveryNotes: "",
  products: "",
};

export function RegisterForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [slugTouched, setSlugTouched] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const previewSlug = useMemo(
    () => (slugTouched ? slugify(form.slug) : slugify(form.storeName)),
    [form.slug, form.storeName, slugTouched],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const parsed = parseQuickProducts(form.products);
    if (parsed.errors.length > 0) {
      setError(parsed.errors[0]);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          slug: previewSlug,
          products: parsed.products,
        }),
      });
      const data = (await response.json()) as {
        redirect?: string;
        error?: string;
      };

      if (!response.ok || !data.redirect) {
        setError(data.error ?? "No pudimos crear la tienda.");
        return;
      }

      if (photoFile) {
        // La sesión ya quedó creada: subimos la foto y la asociamos a la tienda.
        // Si falla, la tienda se crea igual y la foto puede cargarse en Ajustes.
        try {
          const uploadBody = new FormData();
          uploadBody.append("file", photoFile);
          const uploadResponse = await fetch("/api/uploads", {
            method: "POST",
            body: uploadBody,
          });
          const uploadData = (await uploadResponse.json()) as {
            url?: string;
          };

          if (uploadResponse.ok && uploadData.url) {
            await fetch("/api/store", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ photoUrl: uploadData.url }),
            });
          }
        } catch {
          // La tienda ya está creada; la foto se puede reintentar desde Ajustes.
        }
      }

      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-6">
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Tu cuenta
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ownerName" className="label">
              Tu nombre
            </label>
            <input
              id="ownerName"
              required
              className="input"
              value={form.ownerName}
              onChange={(event) => update("ownerName", event.target.value)}
              placeholder="Ana Pérez"
            />
          </div>
          <div>
            <label htmlFor="email" className="label">
              Email de acceso
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="ana@email.com"
            />
          </div>
        </div>
        <div className="sm:max-w-sm">
          <label htmlFor="password" className="label">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            className="input"
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            placeholder="Mínimo 6 caracteres"
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Tu tienda
        </legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="storeName" className="label">
              Nombre de la tienda
            </label>
            <input
              id="storeName"
              required
              className="input"
              value={form.storeName}
              onChange={(event) => update("storeName", event.target.value)}
              placeholder="Estudio Luna"
            />
          </div>
          <div>
            <label htmlFor="slug" className="label">
              URL pública
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3">
              <span className="text-sm text-neutral-500">Ditta/</span>
              <input
                id="slug"
                required
                className="w-full bg-transparent py-2.5 text-sm outline-none"
                value={slugTouched ? form.slug : previewSlug}
                onChange={(event) => {
                  setSlugTouched(true);
                  update("slug", event.target.value);
                }}
                placeholder="estudio-luna"
              />
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              Solo minúsculas, números y guiones.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="profile" className="label">
            Perfil de la tienda
          </label>
          <textarea
            id="profile"
            required
            rows={3}
            className="input"
            value={form.profile}
            onChange={(event) => update("profile", event.target.value)}
            placeholder="Contá qué vendés y qué te hace distinto."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="address" className="label">
              Domicilio
            </label>
            <input
              id="address"
              required
              className="input"
              value={form.address}
              onChange={(event) => update("address", event.target.value)}
              placeholder="Calle 123, Ciudad"
            />
          </div>
          <div>
            <label htmlFor="contact" className="label">
              Teléfono de contacto
            </label>
            <input
              id="contact"
              required
              className="input"
              value={form.contact}
              onChange={(event) => update("contact", event.target.value)}
              placeholder="+54 9 11 5555-5555"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="category" className="label">
              Categoría
            </label>
            <select
              id="category"
              required
              className="input"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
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
            <label htmlFor="neighborhood" className="label">
              Barrio
            </label>
            <input
              id="neighborhood"
              required
              className="input"
              value={form.neighborhood}
              onChange={(event) => update("neighborhood", event.target.value)}
              placeholder="Palermo"
            />
          </div>
          <div>
            <label htmlFor="province" className="label">
              Provincia
            </label>
            <select
              id="province"
              required
              className="input"
              value={form.province}
              onChange={(event) => update("province", event.target.value)}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="whatsapp" className="label">
              WhatsApp (obligatorio)
            </label>
            <input
              id="whatsapp"
              required
              className="input"
              value={form.whatsapp}
              onChange={(event) => update("whatsapp", event.target.value)}
              placeholder="5491155555555"
            />
            <p className="mt-1 text-xs text-neutral-500">
              Con código de país y área, sin espacios ni signos.
            </p>
          </div>
          <div>
            <label htmlFor="contactEmail" className="label">
              Email público (opcional)
            </label>
            <input
              id="contactEmail"
              type="email"
              className="input"
              value={form.contactEmail}
              onChange={(event) => update("contactEmail", event.target.value)}
              placeholder="hola@tutienda.com"
            />
          </div>
        </div>

        <ImageUploader
          label="Foto de perfil (opcional)"
          value={form.photoUrl}
          onChange={(value) => update("photoUrl", value)}
          mode="deferred"
          onDeferredFile={setPhotoFile}
        />

        <div>
          <label htmlFor="deliveryNotes" className="label">
            Entrega (opcional)
          </label>
          <textarea
            id="deliveryNotes"
            rows={2}
            className="input"
            value={form.deliveryNotes}
            onChange={(event) => update("deliveryNotes", event.target.value)}
            placeholder="Ejemplo: envíos a todo el país o retiro en el local."
          />
        </div>

        <div>
          <label htmlFor="products" className="label">
            Primeros productos (opcional)
          </label>
          <textarea
            id="products"
            rows={3}
            className="input font-mono text-xs"
            value={form.products}
            onChange={(event) => update("products", event.target.value)}
            placeholder={"Taza artesanal | 8500 | 12\nCuaderno A5 | 6200 | 30"}
          />
          <p className="mt-1 text-xs text-neutral-500">
            {QUICK_PRODUCTS_HELP}. Después podés sumar más desde el asistente.
          </p>
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-neutral-500">
          Al crear la tienda aceptás las condiciones de uso de Ditta.
        </p>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Creando tienda…" : "Crear tienda"}
        </button>
      </div>
    </form>
  );
}
