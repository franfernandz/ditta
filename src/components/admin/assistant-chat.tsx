"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { formatARS } from "@/lib/currency";
import { couponStatus, describeCouponDiscount } from "@/lib/coupons";
import { IMAGE_ACCEPT, validateImageFile } from "@/lib/images";
import type { Analytics, Coupon } from "@/lib/types";

interface UndoAction {
  type: string;
  payload: Record<string, unknown>;
}

interface Proposal {
  type: string;
  message: string;
  requiresConfirmation: boolean;
  suggestions?: string[];
  payload?: Record<string, unknown>;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  proposal?: Proposal;
  resolved?: boolean;
  analytics?: Analytics;
  coupons?: Coupon[];
  suggestions?: string[];
  undo?: UndoAction;
  undoUsed?: boolean;
  photoProductId?: string;
  photoResolved?: boolean;
}

const SUGGESTIONS = [
  "Ver visitas y ventas",
  "Crear producto Taza azul precio 8500 stock 12",
  "Crear cupón BIENVENIDA 15% toda la tienda",
  "Lunes a viernes mañana y tarde para Consultoría",
  "Dar de baja Cuaderno A5",
  "Aplicar tema wine",
];

function uid(): string {
  return Math.random().toString(36).slice(2);
}

function PhotoPrompt({
  productId,
  onResolved,
}: {
  productId: string;
  onResolved: (text: string) => void;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | null) {
    setError(null);
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);

    try {
      const body = new FormData();
      body.append("file", file);
      const uploadResponse = await fetch("/api/uploads", {
        method: "POST",
        body,
      });
      const uploadData = (await uploadResponse.json()) as {
        url?: string;
        error?: string;
      };

      if (!uploadResponse.ok || !uploadData.url) {
        setError(uploadData.error ?? "No pudimos subir la foto.");
        return;
      }

      const patchResponse = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: uploadData.url }),
      });

      if (!patchResponse.ok) {
        const patchData = (await patchResponse.json()) as { error?: string };
        setError(patchData.error ?? "No pudimos guardar la foto en el ítem.");
        return;
      }

      router.refresh();
      onResolved("Listo. Agregué la foto al ítem.");
    } catch {
      setError("Error de red al subir la foto. Intentá de nuevo.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
      if (cameraRef.current) cameraRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2 rounded-xl bg-white p-3">
      <p className="text-xs font-medium text-neutral-700">
        ¿Querés agregarle una foto?
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-50"
        >
          <Camera className="h-3.5 w-3.5" />
          Tomar foto
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-50"
        >
          <ImagePlus className="h-3.5 w-3.5" />
          Elegir archivo
        </button>
        <button
          type="button"
          onClick={() => onResolved("Listo, el ítem queda sin foto.")}
          disabled={uploading}
          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-neutral-500 disabled:opacity-50"
        >
          Omitir
        </button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(event) => upload(event.target.files?.[0] ?? null)}
      />
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        onChange={(event) => upload(event.target.files?.[0] ?? null)}
      />
      {uploading ? (
        <p className="flex items-center gap-1.5 text-xs text-neutral-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Subiendo foto…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AssistantChat({
  productNames,
  initialAnalytics,
}: {
  productNames: string[];
  initialAnalytics: Analytics;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: uid(),
      role: "assistant",
      text: "¡Hola! Soy tu asistente. Contame qué querés hacer con tu tienda.",
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  void initialAnalytics;

  function scrollToEnd() {
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    });
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;

    setInput("");
    setMessages((current) => [
      ...current,
      { id: uid(), role: "user", text: message },
    ]);
    setBusy(true);
    scrollToEnd();

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await response.json()) as {
        proposal?: Proposal;
        analytics?: Analytics;
        coupons?: Coupon[];
        error?: string;
      };

      if (!response.ok || !data.proposal) {
        setMessages((current) => [
          ...current,
          {
            id: uid(),
            role: "assistant",
            text: data.error ?? "No pude procesar el pedido.",
          },
        ]);
        return;
      }

      setMessages((current) => [
        ...current,
        {
          id: uid(),
          role: "assistant",
          text: data.proposal?.message ?? "",
          proposal: data.proposal,
          suggestions: data.proposal?.suggestions,
          analytics:
            data.proposal?.type === "analytics" ? data.analytics : undefined,
          coupons:
            data.proposal?.type === "list_coupons" ? data.coupons : undefined,
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: uid(),
          role: "assistant",
          text: "Hubo un error de red. Intentá de nuevo.",
        },
      ]);
    } finally {
      setBusy(false);
      scrollToEnd();
    }
  }

  function clearPreviousUndo(current: Message[]): Message[] {
    return current.map((message) =>
      message.undo ? { ...message, undo: undefined } : message,
    );
  }

  async function resolve(messageId: string, proposal: Proposal, accept: boolean) {
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId ? { ...message, resolved: true } : message,
      ),
    );

    if (!accept) {
      setMessages((current) => [
        ...current,
        {
          id: uid(),
          role: "assistant",
          text: "Listo, no hice ningún cambio.",
        },
      ]);
      scrollToEnd();
      return;
    }

    setBusy(true);

    try {
      const response = await fetch("/api/assistant/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: proposal.type,
          payload: proposal.payload ?? {},
        }),
      });
      const data = (await response.json()) as {
        message?: string;
        analytics?: Analytics;
        undo?: UndoAction;
        productId?: string;
        askForImage?: boolean;
        coupons?: Coupon[];
        couponSummary?: string[];
        error?: string;
      };

      setMessages((current) => [
        ...clearPreviousUndo(current),
        {
          id: uid(),
          role: "assistant",
          text: data.message ?? data.error ?? "Listo.",
          analytics: data.analytics,
          undo: data.undo,
          coupons: data.coupons,
          photoProductId:
            data.askForImage && data.productId ? data.productId : undefined,
        },
      ]);
      router.refresh();
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: uid(),
          role: "assistant",
          text: "No pude aplicar el cambio. Intentá de nuevo.",
        },
      ]);
    } finally {
      setBusy(false);
      scrollToEnd();
    }
  }

  function resolvePhoto(messageId: string, text: string) {
    setMessages((current) => [
      ...current.map((message) =>
        message.id === messageId
          ? { ...message, photoResolved: true }
          : message,
      ),
      { id: uid(), role: "assistant", text },
    ]);
    scrollToEnd();
  }

  async function undo(messageId: string, action: UndoAction) {
    if (busy) return;

    setMessages((current) =>
      current.map((message) =>
        message.id === messageId
          ? { ...message, undo: undefined, undoUsed: true }
          : message,
      ),
    );
    setBusy(true);

    try {
      const response = await fetch("/api/assistant/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: action.type, payload: action.payload }),
      });
      const data = (await response.json()) as {
        message?: string;
        undo?: UndoAction;
        error?: string;
      };

      setMessages((current) => [
        ...clearPreviousUndo(current),
        {
          id: uid(),
          role: "assistant",
          text: data.message ?? data.error ?? "Listo.",
        },
      ]);
      router.refresh();
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: uid(),
          role: "assistant",
          text: "No pude deshacer el cambio. Intentá de nuevo.",
        },
      ]);
    } finally {
      setBusy(false);
      scrollToEnd();
    }
  }

  return (
    <div className="card flex h-[calc(100vh-12rem)] min-h-[480px] flex-col">
      <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold">Asistente Ditta</p>
          <p className="text-xs text-neutral-500">
            {productNames.length} productos en tu catálogo
          </p>
        </div>
      </div>

      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={
              message.role === "user"
                ? "flex justify-end"
                : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-neutral-900 px-4 py-2.5 text-sm text-white"
                  : "max-w-[90%] space-y-3 rounded-2xl rounded-bl-sm bg-neutral-100 px-4 py-2.5 text-sm text-neutral-800"
              }
            >
              <p className="whitespace-pre-wrap">{message.text}</p>

              {message.analytics ? (
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-white p-3 text-center">
                  <div>
                    <p className="text-lg font-semibold">
                      {message.analytics.visits}
                    </p>
                    <p className="text-[11px] text-neutral-500">Visitas</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">
                      {message.analytics.orders}
                    </p>
                    <p className="text-[11px] text-neutral-500">Ventas</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">
                      {formatARS(message.analytics.revenueCents)}
                    </p>
                    <p className="text-[11px] text-neutral-500">Facturado</p>
                  </div>
                </div>
              ) : null}

              {message.coupons && message.coupons.length > 0 ? (
                <ul className="space-y-1.5 rounded-xl bg-white p-3 text-xs">
                  {message.coupons.map((coupon) => {
                    const status = couponStatus(coupon);
                    return (
                      <li key={coupon.id} className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{coupon.code}</span>
                        <span className="text-neutral-600">
                          {describeCouponDiscount(coupon)} ·{" "}
                          {coupon.scope === "store"
                            ? "toda la tienda"
                            : `${coupon.productIds.length} ítem(s)`}{" "}
                          ·{" "}
                          {status === "active"
                            ? `${coupon.usedCount}${coupon.maxUses !== null ? `/${coupon.maxUses}` : ""} usos`
                            : status === "inactive"
                              ? "inactivo"
                              : status === "expired"
                                ? "vencido"
                                : "agotado"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              {message.photoProductId && !message.photoResolved ? (
                <PhotoPrompt
                  productId={message.photoProductId}
                  onResolved={(text) => resolvePhoto(message.id, text)}
                />
              ) : null}

              {message.proposal?.requiresConfirmation && !message.resolved ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      resolve(message.id, message.proposal as Proposal, true)
                    }
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      resolve(message.id, message.proposal as Proposal, false)
                    }
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    Cancelar
                  </button>
                </div>
              ) : null}

              {message.suggestions && message.suggestions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {message.suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => send(suggestion)}
                      disabled={busy}
                      className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              ) : null}

              {message.undo && !message.undoUsed ? (
                <button
                  type="button"
                  onClick={() => undo(message.id, message.undo as UndoAction)}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 disabled:opacity-50"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Deshacer
                </button>
              ) : null}
            </div>
          </div>
        ))}

        {busy ? (
          <div className="flex items-center gap-2 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Pensando…
          </div>
        ) : null}
      </div>

      <div className="border-t border-neutral-200 p-3">
        <div className="mb-2 flex gap-1.5 overflow-x-auto">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => send(suggestion)}
              disabled={busy}
              className="shrink-0 rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-600 hover:bg-neutral-50 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Escribí un pedido…"
            className="input"
            aria-label="Mensaje para el asistente"
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="btn-primary shrink-0"
            aria-label="Enviar"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-2 text-[11px] text-neutral-400">
          Ejemplo: “Lunes a viernes mañana y tarde para Consultoría”. Los
          cambios piden confirmación y podés deshacer el último.
        </p>
      </div>
    </div>
  );
}
