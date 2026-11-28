"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Check,
  Loader2,
  Send,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { formatARS } from "@/lib/currency";
import type { Analytics } from "@/lib/types";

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
  suggestions?: string[];
  undo?: UndoAction;
  undoUsed?: boolean;
}

const SUGGESTIONS = [
  "Ver visitas y ventas",
  "Crear producto Taza azul precio 8500 stock 12",
  "Lunes a viernes mañana y tarde para Consultoría",
  "Dar de baja Cuaderno A5",
  "Aplicar tema wine",
];

function uid(): string {
  return Math.random().toString(36).slice(2);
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
