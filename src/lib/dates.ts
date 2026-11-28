import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { TIME_BLOCKS, WEEKDAYS, type TimeBlock, type Weekday } from "@/lib/types";

export const STORE_TZ = "America/Argentina/Buenos_Aires";

export interface Slot {
  start: string;
  end: string;
  label: string;
}

export interface TimeBlockWindow {
  label: string;
  startMinute: number;
  endMinute: number;
}

/**
 * Franjas fijas en GMT-3 definidas por DR-002. La franja noche termina a las
 * 00:00 del día siguiente, por eso su fin es el minuto 1440.
 */
export const TIME_BLOCK_WINDOWS: Record<TimeBlock, TimeBlockWindow> = {
  morning: { label: "Mañana", startMinute: 7 * 60, endMinute: 12 * 60 },
  afternoon: { label: "Tarde", startMinute: 12 * 60, endMinute: 19 * 60 },
  evening: { label: "Noche", startMinute: 19 * 60, endMinute: 24 * 60 },
};

export const DEFAULT_TIME_BLOCKS: TimeBlock[] = ["morning", "afternoon"];

export function formatStoreDate(value: string | Date): string {
  return formatInTimeZone(new Date(value), STORE_TZ, "dd/MM/yyyy");
}

export function formatStoreDateTime(value: string | Date): string {
  return formatInTimeZone(new Date(value), STORE_TZ, "dd/MM/yyyy HH:mm");
}

export function formatStoreTime(value: string | Date): string {
  return formatInTimeZone(new Date(value), STORE_TZ, "HH:mm");
}

export function todayInStoreTz(): string {
  return formatInTimeZone(new Date(), STORE_TZ, "yyyy-MM-dd");
}

/** Día de la semana de una fecha ISO (yyyy-MM-dd) interpretada en GMT-3. */
export function weekdayOf(dateISO: string): Weekday {
  const index = new Date(`${dateISO}T12:00:00-03:00`).getUTCDay();
  return WEEKDAYS[(index + 6) % 7];
}

function slotLabel(minutes: number): string {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mins = String(minutes % 60).padStart(2, "0");
  return `${hours}:${mins}`;
}

/**
 * Genera los turnos de una fecha para las franjas habilitadas. Un turno solo
 * se genera si la duración completa entra dentro de la franja.
 */
export function buildSlots(
  dateISO: string,
  durationMinutes: number,
  blocks: TimeBlock[] = DEFAULT_TIME_BLOCKS,
): Slot[] {
  const slots: Slot[] = [];
  const duration = Math.max(15, durationMinutes);
  const enabled = TIME_BLOCKS.filter((block) => blocks.includes(block));

  for (const block of enabled) {
    const window = TIME_BLOCK_WINDOWS[block];

    for (
      let minutes = window.startMinute;
      minutes + duration <= window.endMinute;
      minutes += duration
    ) {
      const start = fromZonedTime(
        `${dateISO}T${slotLabel(minutes)}:00`,
        STORE_TZ,
      );
      const end = new Date(start.getTime() + duration * 60_000);

      slots.push({
        start: start.toISOString(),
        end: end.toISOString(),
        label: slotLabel(minutes),
      });
    }
  }

  return slots.sort(
    (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
  );
}

export function isFuture(value: string | Date): boolean {
  return new Date(value).getTime() > Date.now();
}

export function nextDays(count: number): Array<{ iso: string; label: string }> {
  const days: Array<{ iso: string; label: string }> = [];

  for (let index = 0; index < count; index += 1) {
    const date = new Date(Date.now() + index * 86_400_000);
    days.push({
      iso: formatInTimeZone(date, STORE_TZ, "yyyy-MM-dd"),
      label: formatInTimeZone(date, STORE_TZ, "EEE dd/MM"),
    });
  }

  return days;
}
