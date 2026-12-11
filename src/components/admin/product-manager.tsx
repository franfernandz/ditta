"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, Loader2, Pencil, Plus, X } from "lucide-react";
import { centsToInput, formatARS, parsePriceToCents } from "@/lib/currency";
import {
  TIME_BLOCK_SHORT_LABELS,
  WEEKDAY_LABELS,
  defaultAvailability,
  normalizeAvailability,
} from "@/lib/availability";
import {
  TIME_BLOCKS,
  WEEKDAYS,
  type Product,
  type WeeklyAvailability,
} from "@/lib/types";
import { ImageUploader } from "@/components/admin/image-uploader";
import {
  DigitalFileUploader,
  type DigitalFileValue,
} from "@/components/admin/digital-file-uploader";

interface FormState {
  name: string;
  description: string;
  price: string;
  stock: string;
  type: "product" | "service" | "digital";
  status: "draft" | "active" | "archived";
  imageUrl: string;
  digitalFileName: string;
  digitalFilePath: string;
  digitalFileSize: number;
  digitalFileType: string;
  calendarEnabled: boolean;
  durationMinutes: string;
  capacityPerSlot: string;
  availability: WeeklyAvailability;
}

function toForm(product: Product | null): FormState {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product ? centsToInput(product.priceCents) : "",
    stock: product ? String(product.stock) : "0",
    type: product?.type ?? "product",
    status: product?.status ?? "active",
    imageUrl: product?.imageUrl ?? "",
    digitalFileName: product?.digitalFileName ?? "",
    digitalFilePath: product?.digitalFilePath ?? "",
    digitalFileSize: product?.digitalFileSize ?? 0,
    digitalFileType: product?.digitalFileType ?? "",
    calendarEnabled: product?.calendarEnabled ?? false,
    durationMinutes: String(product?.durationMinutes ?? 60),
    capacityPerSlot: String(product?.capacityPerSlot ?? 1),
    availability: product
      ? normalizeAvailability(product.availability)
      : defaultAvailability(),
  };
}

function toggleBlock(
  availability: WeeklyAvailability,
  day: (typeof WEEKDAYS)[number],
  block: (typeof TIME_BLOCKS)[number],
): WeeklyAvailability {
  const current = availability[day] ?? [];
  const next = current.includes(block)
    ? current.filter((item) => item !== block)
    : [...current, block];

  const updated = { ...availability };
  if (next.length === 0) {
    delete updated[day];
  } else {
    updated[day] = TIME_BLOCKS.filter((item) => next.includes(item));
  }
  return updated;
}

export function ProductManager({ products }: { products: Product[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(toForm(null));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState<string | null>(null);

  function startCreate() {
    setEditing(null);
    setForm(toForm(null));
    setError(null);
    setOpen(true);
  }

  function startEdit(product: Product) {
    setEditing(product);
    setForm(toForm(product));
    setError(null);
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (form.type === "digital" && !form.digitalFilePath) {
      setError("Subí el archivo digital que recibirá el comprador.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name,
      description: form.description,
      priceCents: parsePriceToCents(form.price),
      stock: form.type === "digital" ? 0 : Number(form.stock) || 0,
      type: form.type,
      status: form.status,
      imageUrl: form.imageUrl,
      ...(form.type === "digital"
        ? {
            digitalFileName: form.digitalFileName,
            digitalFilePath: form.digitalFilePath,
            digitalFileSize: form.digitalFileSize,
            digitalFileType: form.digitalFileType,
          }
        : {}),
      calendarEnabled: form.type === "service" && form.calendarEnabled,
      durationMinutes: Number(form.durationMinutes) || 60,
      capacityPerSlot: Number(form.capacityPerSlot) || 1,
      availability: form.availability,
    };

    try {
      const response = await fetch(
        editing ? `/api/products/${editing.id}` : "/api/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "No pudimos guardar el producto.");
        return;
      }

      setOpen(false);
      router.refresh();
    } catch {
      setError("Error de red. Intentá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  async function archive(product: Product) {
    if (!window.confirm(`¿Archivar “${product.name}”? Dejará de verse en la tienda.`)) {
      return;
    }

    setArchiving(product.id);
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });
      if (response.ok) router.refresh();
    } finally {
      setArchiving(null);
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Catálogo</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {products.length} ítems. Los servicios con calendario piden turno
            antes de la compra.
          </p>
        </div>
        <button type="button" onClick={startCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nuevo producto o servicio
        </button>
      </div>

      {products.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-medium">Todavía no cargaste productos</p>
          <p className="mt-1 text-sm text-neutral-600">
            Creá el primero o pedíselo a Ditta.
          </p>
          <button type="button" onClick={startCreate} className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            Crear producto
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="divide-y divide-neutral-200">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{product.name}</p>
                    <span
                      className={
                        product.type === "digital"
                          ? "rounded-full bg-violet-50 px-2 py-0.5 text-[11px] text-violet-700"
                          : "rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-600"
                      }
                    >
                      {product.type === "service"
                        ? "Servicio"
                        : product.type === "digital"
                          ? "Digital"
                          : "Producto"}
                    </span>
                    {product.calendarEnabled ? (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700">
                        Calendario
                      </span>
                    ) : null}
                    {product.status !== "active" ? (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700">
                        {product.status === "draft" ? "Borrador" : "Archivado"}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-neutral-500">
                    {product.description || "Sin descripción"}
                  </p>
                </div>
                <div className="flex items-center gap-4 sm:gap-6">
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {formatARS(product.priceCents)}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {product.type === "digital"
                        ? "Descarga digital"
                        : `Stock ${product.stock}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(product)}
                      className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
                      aria-label={`Editar ${product.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => archive(product)}
                      disabled={archiving === product.id}
                      className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Archivar ${product.name}`}
                    >
                      {archiving === product.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-neutral-900/40 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editing ? "Editar ítem" : "Nuevo producto o servicio"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100"
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={save} className="mt-4 space-y-4">
              <div>
                <label htmlFor="p-name" className="label">
                  Nombre
                </label>
                <input
                  id="p-name"
                  required
                  className="input"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </div>

              <div>
                <label htmlFor="p-desc" className="label">
                  Descripción
                </label>
                <textarea
                  id="p-desc"
                  rows={3}
                  className="input"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="p-price" className="label">
                    Precio (ARS)
                  </label>
                  <input
                    id="p-price"
                    required
                    inputMode="decimal"
                    className="input"
                    value={form.price}
                    onChange={(event) =>
                      setForm({ ...form, price: event.target.value })
                    }
                    placeholder="8500"
                  />
                  <p className="mt-1 text-xs text-neutral-500">
                    Usá 0 para un producto o servicio gratuito.
                  </p>
                </div>
                {form.type !== "digital" ? (
                  <div>
                    <label htmlFor="p-stock" className="label">
                      Stock
                    </label>
                    <input
                      id="p-stock"
                      type="number"
                      min={0}
                      className="input"
                      value={form.stock}
                      onChange={(event) =>
                        setForm({ ...form, stock: event.target.value })
                      }
                    />
                  </div>
                ) : (
                  <div className="rounded-xl bg-violet-50 px-3 py-2 text-sm text-violet-800">
                    Los productos digitales no manejan stock: se pueden vender
                    sin límite.
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="p-type" className="label">
                    Tipo
                  </label>
                  <select
                    id="p-type"
                    className="input"
                    value={form.type}
                    onChange={(event) => {
                      const type = event.target.value as FormState["type"];
                      setForm({
                        ...form,
                        type,
                        calendarEnabled:
                          type === "service" && form.calendarEnabled,
                        stock: type === "digital" ? "0" : form.stock,
                      });
                    }}
                  >
                    <option value="product">Producto</option>
                    <option value="service">Servicio</option>
                    <option value="digital">Producto digital</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="p-status" className="label">
                    Estado
                  </label>
                  <select
                    id="p-status"
                    className="input"
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as FormState["status"],
                      })
                    }
                  >
                    <option value="active">Publicado</option>
                    <option value="draft">Borrador</option>
                    <option value="archived">Archivado</option>
                  </select>
                </div>
              </div>

              <ImageUploader
                label="Imagen del ítem (opcional)"
                value={form.imageUrl}
                onChange={(value) => setForm({ ...form, imageUrl: value })}
              />

              {form.type === "digital" ? (
                <DigitalFileUploader
                  value={
                    form.digitalFilePath
                      ? {
                          name: form.digitalFileName,
                          path: form.digitalFilePath,
                          size: form.digitalFileSize,
                          type: form.digitalFileType,
                        }
                      : null
                  }
                  onChange={(value: DigitalFileValue | null) =>
                    setForm({
                      ...form,
                      digitalFileName: value?.name ?? "",
                      digitalFilePath: value?.path ?? "",
                      digitalFileSize: value?.size ?? 0,
                      digitalFileType: value?.type ?? "",
                    })
                  }
                />
              ) : null}

              {form.type === "service" ? (
                <div className="rounded-xl border border-neutral-200 p-4">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={form.calendarEnabled}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          calendarEnabled: event.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-neutral-300"
                    />
                    Requiere turno (calendario)
                  </label>
                  {form.calendarEnabled ? (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="p-duration" className="label">
                          Duración (minutos)
                        </label>
                        <input
                          id="p-duration"
                          type="number"
                          min={15}
                          step={15}
                          className="input"
                          value={form.durationMinutes}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              durationMinutes: event.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <label htmlFor="p-capacity" className="label">
                          Capacidad por franja
                        </label>
                        <input
                          id="p-capacity"
                          type="number"
                          min={1}
                          className="input"
                          value={form.capacityPerSlot}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              capacityPerSlot: event.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  ) : null}

                  {form.calendarEnabled ? (
                    <div className="mt-4 border-t border-neutral-200 pt-4">
                      <p className="text-sm font-medium">
                        Días y franjas disponibles
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        En GMT-3. Solo se ofrecen los turnos configurados.
                      </p>
                      <div className="mt-3 space-y-2">
                        {WEEKDAYS.map((day) => (
                          <div
                            key={day}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <span className="w-24 text-sm capitalize text-neutral-700">
                              {WEEKDAY_LABELS[day]}
                            </span>
                            {TIME_BLOCKS.map((block) => (
                              <label
                                key={block}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2 py-1 text-xs text-neutral-700"
                              >
                                <input
                                  type="checkbox"
                                  className="h-3.5 w-3.5 rounded border-neutral-300"
                                  checked={(
                                    form.availability[day] ?? []
                                  ).includes(block)}
                                  onChange={(event) =>
                                    setForm({
                                      ...form,
                                      availability: toggleBlock(
                                        form.availability,
                                        day,
                                        block,
                                      ),
                                    })
                                  }
                                />
                                {TIME_BLOCK_SHORT_LABELS[block]}
                              </label>
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              ) : null}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-ghost"
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  {editing ? "Guardar cambios" : "Crear"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
