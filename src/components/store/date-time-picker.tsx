"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { nextDays } from "@/lib/dates";
import type { AvailableSlot } from "@/lib/slots";

interface Props {
  productId: string;
  durationMinutes: number;
  onSelect: (slot: AvailableSlot | null) => void;
}

export function DateTimePicker({ productId, durationMinutes, onSelect }: Props) {
  const [days, setDays] = useState<Array<{ iso: string; label: string }>>([]);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);

  useEffect(() => {
    const upcoming = nextDays(7);
    setDays(upcoming);
    setDate(upcoming[0]?.iso ?? null);
  }, []);

  useEffect(() => {
    if (!date) return;
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      setReason(null);
      setSelectedStart(null);
      onSelect(null);

      try {
        const response = await fetch(
          `/api/slots?productId=${encodeURIComponent(productId)}&date=${encodeURIComponent(date as string)}`,
          { cache: "no-store" },
        );
        const data = (await response.json()) as {
          slots?: AvailableSlot[];
          reason?: string | null;
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          setError(data.error ?? "No pudimos cargar los horarios.");
          setSlots([]);
          return;
        }
        setReason(data.reason ?? null);
        setSlots(data.slots ?? []);
      } catch {
        if (active) setError("Error de red al cargar los horarios.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
    // onSelect is stable enough for this flow
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, productId]);

  const hasAvailability = slots.some((slot) => slot.available);

  return (
    <div className="rounded-2xl border border-neutral-200 p-4">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4 w-4" />
        <h3 className="text-sm font-semibold">Elegí fecha y hora</h3>
      </div>
      <p className="mt-1 text-xs text-neutral-500">
        Horarios en GMT-3. Duración: {durationMinutes} minutos.
      </p>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {days.map((day) => (
          <button
            key={day.iso}
            type="button"
            onClick={() => setDate(day.iso)}
            className={
              date === day.iso
                ? "theme-primary shrink-0 rounded-xl px-3 py-2 text-xs font-semibold capitalize"
                : "shrink-0 rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium capitalize text-neutral-700 hover:bg-neutral-50"
            }
            aria-pressed={date === day.iso}
          >
            {day.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Cargando horarios…
          </p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : !hasAvailability ? (
          <p className="rounded-xl bg-neutral-50 px-3 py-3 text-sm text-neutral-600">
            {reason === "holiday"
              ? "La tienda no toma reservas en feriados. Probá con otra fecha."
              : reason === "day_disabled"
                ? "La tienda no atiende este día. Probá con otra fecha."
                : "No hay horarios disponibles para este día. Probá con otra fecha."}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.map((slot) => (
              <button
                key={slot.start}
                type="button"
                disabled={!slot.available}
                onClick={() => {
                  setSelectedStart(slot.start);
                  onSelect(slot);
                }}
                className={
                  selectedStart === slot.start
                    ? "theme-primary rounded-xl px-2 py-2 text-sm font-semibold"
                    : "rounded-xl border border-neutral-200 px-2 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-300"
                }
                aria-pressed={selectedStart === slot.start}
              >
                {slot.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
