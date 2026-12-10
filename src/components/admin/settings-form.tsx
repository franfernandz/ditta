"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Sparkles, Truck, Unplug } from "lucide-react";
import { ImageUploader } from "@/components/admin/image-uploader";
import { PROVINCES, STORE_CATEGORIES } from "@/lib/locations";
import { TRIAL_PRODUCT_LIMIT, TRIAL_SALES_LIMIT } from "@/lib/plan";

interface Props {
  initial: {
    name: string;
    slug: string;
    profile: string;
    photoUrl: string;
    address: string;
    category: string;
    neighborhood: string;
    province: string;
    contact: string;
    whatsapp: string;
    email: string;
    deliveryNotes: string;
    reserveOnHolidays: boolean;
    transferAlias: string;
    transferDiscountPercent: number;
    mpConnected: boolean;
    mpConnectionStatus: "connected" | "expired" | "revoked" | null;
    mpOauthAvailable: boolean;
    mpNotice: { kind: "success" | "error"; text: string } | null;
    plan: "trial" | "pro";
    trialProducts: number;
    trialSales: number;
    miCorreoEnabled: boolean;
    miCorreoEnvironment: "test" | "production";
    miCorreoCustomerId: string;
    miCorreoUser: string;
    miCorreoHasPassword: boolean;
    miCorreoOriginPostalCode: string;
    packageWeightGrams: number;
    packageHeightCm: number;
    packageWidthCm: number;
    packageLengthCm: number;
  };
}

export function SettingsForm({ initial }: Props) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [mpToken, setMpToken] = useState("");
  const [mpNotice, setMpNotice] = useState(initial.mpNotice);
  const [miCorreoPassword, setMiCorreoPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // El aviso de OAuth viene en la URL. Lo limpiamos para que no reaparezca al
  // recargar o al desconectar desde la misma pantalla.
  useEffect(() => {
    if (!initial.mpNotice) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("mp")) return;
    url.searchParams.delete("mp");
    url.searchParams.delete("reason");
    window.history.replaceState({}, "", url.toString());
  }, [initial.mpNotice]);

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
    setMpNotice(null);

    const body: Record<string, unknown> = {
      name: form.name,
      slug: form.slug,
      profile: form.profile,
      photoUrl: form.photoUrl,
      address: form.address,
      category: form.category,
      neighborhood: form.neighborhood,
      province: form.province,
      contact: form.contact,
      whatsapp: form.whatsapp,
      email: form.email,
      deliveryNotes: form.deliveryNotes,
      reserveOnHolidays: form.reserveOnHolidays,
      transferAlias: form.transferAlias,
      transferDiscountPercent: form.transferDiscountPercent,
      miCorreoEnabled: form.miCorreoEnabled,
      miCorreoEnvironment: form.miCorreoEnvironment,
      miCorreoCustomerId: form.miCorreoCustomerId,
      miCorreoUser: form.miCorreoUser,
      miCorreoOriginPostalCode: form.miCorreoOriginPostalCode,
      packageWeightGrams: form.packageWeightGrams,
      packageHeightCm: form.packageHeightCm,
      packageWidthCm: form.packageWidthCm,
      packageLengthCm: form.packageLengthCm,
    };

    if (mpToken.trim()) body.mpAccessToken = mpToken.trim();
    if (miCorreoPassword.trim()) body.miCorreoPassword = miCorreoPassword.trim();

    const ok = await patch(body, "Cambios guardados.");
    if (ok) {
      const manualToken = mpToken.trim();
      setMpToken("");
      setForm((current) => ({
        ...current,
        mpConnected: current.mpConnected || Boolean(manualToken),
        mpConnectionStatus: manualToken
          ? "connected"
          : current.mpConnectionStatus,
        miCorreoHasPassword:
          current.miCorreoHasPassword || Boolean(miCorreoPassword.trim()),
      }));
      setMiCorreoPassword("");
    }
  }

  async function disconnectMp() {
    setSaving(true);
    setError(null);
    setMpNotice(null);

    try {
      const response = await fetch(
        "/api/integrations/mercadopago/disconnect",
        { method: "POST" },
      );
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No pudimos desconectar Mercado Pago.");
        return;
      }

      setForm((current) => ({
        ...current,
        mpConnected: false,
        mpConnectionStatus: null,
      }));
      setMpNotice({
        kind: "success",
        text: "Mercado Pago desconectado. Podés volver a conectarlo cuando quieras.",
      });
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setSaving(false);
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

      <section className={`card p-5 ${form.plan === "pro" ? "border-emerald-200" : ""}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Plan de la tienda</h2>
          <span
            className={
              form.plan === "pro"
                ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                : "inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700"
            }
          >
            <Sparkles className="h-3.5 w-3.5" />
            {form.plan === "pro" ? "Ditta Pro" : "Período de prueba"}
          </span>
        </div>
        {form.plan === "pro" ? (
          <p className="mt-2 text-sm text-neutral-600">
            Tu tienda no tiene límite de productos ni de ventas.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-neutral-600">
              El período de prueba permite hasta {TRIAL_PRODUCT_LIMIT} productos
              y {TRIAL_SALES_LIMIT} ventas. Después podés pasar a Ditta Pro.
            </p>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <p className="rounded-xl bg-neutral-50 px-3 py-2">
                Productos:{" "}
                <strong>
                  {form.trialProducts}/{TRIAL_PRODUCT_LIMIT}
                </strong>
              </p>
              <p className="rounded-xl bg-neutral-50 px-3 py-2">
                Ventas:{" "}
                <strong>
                  {form.trialSales}/{TRIAL_SALES_LIMIT}
                </strong>
              </p>
            </div>
            <Link
              href="/#precios"
              className="mt-3 inline-block text-sm font-medium underline"
            >
              Ver Ditta Pro
            </Link>
          </>
        )}
      </section>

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

        <div className="mt-4">
          <ImageUploader
            label="Foto de perfil"
            value={form.photoUrl}
            onChange={(value) => setForm({ ...form, photoUrl: value })}
          />
        </div>

        <div className="mt-4">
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

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="s-category" className="label">
              Categoría
            </label>
            <select
              id="s-category"
              required
              className="input"
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value })
              }
            >
              {STORE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="s-neighborhood" className="label">
              Barrio
            </label>
            <input
              id="s-neighborhood"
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
            <label htmlFor="s-province" className="label">
              Provincia
            </label>
            <select
              id="s-province"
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

        <p className="mt-2 text-xs text-neutral-500">
          La categoría, el barrio y la provincia se usan para que los clientes
          encuentren tu tienda en el directorio público.
        </p>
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
        <h2 className="text-base font-semibold">Reservas</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Aplica a todos los servicios con calendario de la tienda.
        </p>
        <label className="mt-4 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={form.reserveOnHolidays}
            onChange={(event) =>
              setForm({ ...form, reserveOnHolidays: event.target.checked })
            }
            className="mt-0.5 h-4 w-4 rounded border-neutral-300"
          />
          <span>
            <span className="font-medium">Reservar en feriados</span>
            <span className="mt-0.5 block text-neutral-600">
              Si lo desactivás, los feriados nacionales no muestran turnos.
            </span>
          </span>
        </label>
      </section>

      <section className="card p-5">
        <h2 className="text-base font-semibold">Transferencia bancaria</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Si cargás un alias, tus clientes van a poder elegir pagar por
          transferencia. El descuento se aplica sobre el total después del
          cupón.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_180px]">
          <div>
            <label htmlFor="s-transfer-alias" className="label">
              Alias
            </label>
            <input
              id="s-transfer-alias"
              className="input"
              value={form.transferAlias}
              onChange={(event) =>
                setForm({ ...form, transferAlias: event.target.value })
              }
              placeholder="Ej. mi.tienda"
              maxLength={80}
            />
          </div>
          <div>
            <label htmlFor="s-transfer-discount" className="label">
              Descuento (%)
            </label>
            <input
              id="s-transfer-discount"
              type="number"
              min={0}
              max={100}
              step={1}
              className="input"
              value={form.transferDiscountPercent}
              onChange={(event) =>
                setForm({
                  ...form,
                  transferDiscountPercent: Math.min(
                    100,
                    Math.max(0, Number(event.target.value) || 0),
                  ),
                })
              }
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-neutral-500">
          Dejá el descuento en 0 si no querés ofrecer uno. Sin alias, la opción
          de transferencia no se muestra en el checkout.
        </p>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Truck className="h-4 w-4" />
            Correo Argentino (MiCorreo)
          </h2>
          <span
            className={
              form.miCorreoEnabled
                ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                : "rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600"
            }
          >
            {form.miCorreoEnabled ? "Habilitado" : "Deshabilitado"}
          </span>
        </div>
        <p className="mt-2 text-sm text-neutral-600">
          Cotizá envíos a domicilio o retiro en sucursal directo desde el
          checkout. Los envíos de pedidos pagados se importan a MiCorreo
          automáticamente.
        </p>

        <label className="mt-4 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={form.miCorreoEnabled}
            onChange={(event) =>
              setForm({ ...form, miCorreoEnabled: event.target.checked })
            }
            className="mt-0.5 h-4 w-4 rounded border-neutral-300"
          />
          <span>
            <span className="font-medium">Ofrecer envíos con MiCorreo</span>
            <span className="mt-0.5 block text-neutral-600">
              Necesitás credenciales de la API, el código postal de origen y las
              medidas del paquete.
            </span>
          </span>
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="s-micorreo-env" className="label">
              Ambiente
            </label>
            <select
              id="s-micorreo-env"
              className="input"
              value={form.miCorreoEnvironment}
              onChange={(event) =>
                setForm({
                  ...form,
                  miCorreoEnvironment: event.target.value as
                    | "test"
                    | "production",
                })
              }
            >
              <option value="test">Pruebas (test)</option>
              <option value="production">Producción</option>
            </select>
          </div>
          <div>
            <label htmlFor="s-micorreo-origin" className="label">
              Código postal de origen
            </label>
            <input
              id="s-micorreo-origin"
              className="input"
              value={form.miCorreoOriginPostalCode}
              onChange={(event) =>
                setForm({
                  ...form,
                  miCorreoOriginPostalCode: event.target.value.toUpperCase(),
                })
              }
              placeholder="Ej. 1425 o C1425ABC"
            />
          </div>
          <div>
            <label htmlFor="s-micorreo-customer" className="label">
              Customer ID
            </label>
            <input
              id="s-micorreo-customer"
              className="input"
              value={form.miCorreoCustomerId}
              onChange={(event) =>
                setForm({ ...form, miCorreoCustomerId: event.target.value })
              }
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="s-micorreo-user" className="label">
              Usuario de la API
            </label>
            <input
              id="s-micorreo-user"
              className="input"
              value={form.miCorreoUser}
              onChange={(event) =>
                setForm({ ...form, miCorreoUser: event.target.value })
              }
              autoComplete="off"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="s-micorreo-password" className="label">
            Contraseña de la API
          </label>
          <input
            id="s-micorreo-password"
            type="password"
            className="input"
            value={miCorreoPassword}
            onChange={(event) => setMiCorreoPassword(event.target.value)}
            placeholder={
              form.miCorreoHasPassword
                ? "Ya guardada. Ingresá una nueva para reemplazarla."
                : "Contraseña provista por Correo Argentino"
            }
            autoComplete="off"
          />
        </div>

        <div className="mt-4">
          <p className="label">Paquete por defecto</p>
          <div className="grid gap-3 sm:grid-cols-4">
            {(
              [
                ["packageWeightGrams", "Peso (g)", 1],
                ["packageHeightCm", "Alto (cm)", 1],
                ["packageWidthCm", "Ancho (cm)", 1],
                ["packageLengthCm", "Largo (cm)", 1],
              ] as const
            ).map(([field, label, min]) => (
              <div key={field}>
                <label htmlFor={`s-${field}`} className="label">
                  {label}
                </label>
                <input
                  id={`s-${field}`}
                  type="number"
                  min={min}
                  step={1}
                  className="input"
                  value={form[field]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [field]: Math.max(
                        min,
                        Math.round(Number(event.target.value) || min),
                      ),
                    })
                  }
                />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            Se usan para cotizar cada envío. Si el pedido lleva varias unidades,
            el peso se multiplica por la cantidad.
          </p>
        </div>

        {form.miCorreoHasPassword ? (
          <button
            type="button"
            onClick={() =>
              patch(
                { clearMiCorreoPassword: true, miCorreoEnabled: false },
                "Contraseña de MiCorreo eliminada.",
              ).then((ok) => {
                if (ok) {
                  setForm((current) => ({
                    ...current,
                    miCorreoHasPassword: false,
                    miCorreoEnabled: false,
                  }));
                }
              })
            }
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-red-600 underline"
          >
            <Unplug className="h-4 w-4" />
            Borrar contraseña y deshabilitar
          </button>
        ) : null}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Mercado Pago</h2>
          {form.mpConnected &&
          (form.mpConnectionStatus === "connected" ||
            form.mpConnectionStatus === null) ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Conectado
            </span>
          ) : form.mpConnected ? (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
              Reconectar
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

        {mpNotice ? (
          <p
            className={
              mpNotice.kind === "success"
                ? "mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700"
                : "mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700"
            }
          >
            {mpNotice.text}
          </p>
        ) : null}

        {form.mpConnected &&
        (form.mpConnectionStatus === "revoked" ||
          form.mpConnectionStatus === "expired") ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            La conexión con Mercado Pago venció o fue revocada. Reconectá la
            cuenta para volver a cobrar con Checkout.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {form.mpOauthAvailable ? (
            <a
              href="/api/integrations/mercadopago/start"
              className="btn-primary"
            >
              {form.mpConnected
                ? "Reconectar con Mercado Pago"
                : "Conectar con Mercado Pago"}
            </a>
          ) : (
            <p className="text-xs text-neutral-500">
              OAuth no está configurado en el servidor. Podés conectar la cuenta
              con un token manual.
            </p>
          )}

          {form.mpConnected ? (
            <button
              type="button"
              onClick={disconnectMp}
              disabled={saving}
              className="inline-flex items-center gap-1.5 text-sm text-red-600 underline"
            >
              <Unplug className="h-4 w-4" />
              Desconectar
            </button>
          ) : null}
        </div>

        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-neutral-600">
            Usar un token manual (alternativa)
          </summary>
          <div className="mt-3">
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
                  ? "Ya conectado. Pegá uno nuevo para reemplazar la conexión."
                  : "Pegá el Access Token de Mercado Pago"
              }
              autoComplete="off"
              aria-describedby="s-mp-help"
            />
            <p id="s-mp-help" className="mt-1 text-xs text-neutral-500">
              Lo encontrás en Mercado Pago → Credenciales → Access Token. Al
              guardar, se reemplaza la conexión OAuth.
            </p>
          </div>
        </details>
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
