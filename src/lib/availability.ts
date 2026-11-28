import {
  TIME_BLOCKS,
  WEEKDAYS,
  type TimeBlock,
  type Weekday,
  type WeeklyAvailability,
} from "@/lib/types";
import { buildSlots, weekdayOf } from "@/lib/dates";

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  monday: "lunes",
  tuesday: "martes",
  wednesday: "miércoles",
  thursday: "jueves",
  friday: "viernes",
  saturday: "sábado",
  sunday: "domingo",
};

export const TIME_BLOCK_LABELS: Record<TimeBlock, string> = {
  morning: "Mañana (07:00-12:00)",
  afternoon: "Tarde (12:00-19:00)",
  evening: "Noche (19:00-00:00)",
};

export const TIME_BLOCK_SHORT_LABELS: Record<TimeBlock, string> = {
  morning: "mañana",
  afternoon: "tarde",
  evening: "noche",
};

/** Disponibilidad inicial: todos los días, mañana y tarde. */
export function defaultAvailability(): WeeklyAvailability {
  const availability: WeeklyAvailability = {};
  for (const day of WEEKDAYS) {
    availability[day] = [...TIME_BLOCKS].slice(0, 2);
  }
  return availability;
}

function isTimeBlock(value: unknown): value is TimeBlock {
  return typeof value === "string" && (TIME_BLOCKS as readonly string[]).includes(value);
}

function isWeekday(value: string): value is Weekday {
  return (WEEKDAYS as readonly string[]).includes(value);
}

/**
 * Normaliza la disponibilidad guardada. Un valor ausente usa el default;
 * un objeto explícito conserva solo días y franjas válidas (puede quedar vacío).
 */
export function normalizeAvailability(value: unknown): WeeklyAvailability {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return defaultAvailability();
  }

  const source = value as Record<string, unknown>;
  const availability: WeeklyAvailability = {};

  for (const day of WEEKDAYS) {
    const raw = source[day];
    if (!Array.isArray(raw)) continue;
    const blocks = TIME_BLOCKS.filter((block) => raw.includes(block));
    if (blocks.length > 0) availability[day] = blocks;
  }

  return availability;
}

export function blocksForDate(
  availability: WeeklyAvailability,
  dateISO: string,
): TimeBlock[] {
  return availability[weekdayOf(dateISO)] ?? [];
}

/** Indica si el inicio de un turno pertenece a un día y franja habilitados. */
export function isSlotWithinAvailability(
  availability: WeeklyAvailability,
  dateISO: string,
  durationMinutes: number,
  slotStart: string,
): boolean {
  const blocks = blocksForDate(availability, dateISO);
  if (blocks.length === 0) return false;
  return buildSlots(dateISO, durationMinutes, blocks).some(
    (slot) => slot.start === slotStart,
  );
}

export function availabilitySummary(availability: WeeklyAvailability): string {
  const days = WEEKDAYS.filter((day) => (availability[day] ?? []).length > 0);
  const blocks = TIME_BLOCKS.filter((block) =>
    days.some((day) => availability[day]?.includes(block)),
  );

  if (days.length === 0) return "sin días habilitados";
  return `${days.map((day) => WEEKDAY_LABELS[day]).join(", ")} · ${blocks
    .map((block) => TIME_BLOCK_SHORT_LABELS[block])
    .join(", ")}`;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const DAY_PATTERNS: Array<{ day: Weekday; pattern: RegExp }> = (
  Object.keys(WEEKDAY_LABELS) as Weekday[]
).map((day) => ({
  day,
  // lunes / lúnes, sábado / sabados, etc. sin acentos.
  pattern: new RegExp(`\\b${normalizeText(WEEKDAY_LABELS[day]).replace(/s$/, "")}(?:s|es)?\\b`),
}));

export interface ParsedAvailability {
  days: Weekday[];
  blocks: TimeBlock[];
}

/**
 * Interpreta frases como "lunes a viernes mañana y tarde",
 * "sábados y domingos de 12 a 19" o "todos los días noche".
 */
export function parseAvailabilityPhrase(input: string): ParsedAvailability | null {
  const text = normalizeText(input);
  let days: Weekday[] = [];

  if (/todos\s+los\s+dias|toda\s+la\s+semana/.test(text)) {
    days = [...WEEKDAYS];
  } else if (/fin(?:es)?\s+de\s+semana/.test(text)) {
    days = ["saturday", "sunday"];
  } else if (/dias\s+habiles/.test(text)) {
    days = ["monday", "tuesday", "wednesday", "thursday", "friday"];
  } else {
    const range = text.match(
      /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/,
    );

    if (range) {
      const start = WEEKDAYS.find(
        (day) => normalizeText(WEEKDAY_LABELS[day]) === range[1],
      );
      const end = WEEKDAYS.find(
        (day) => normalizeText(WEEKDAY_LABELS[day]) === range[2],
      );
      if (start && end) {
        const startIndex = WEEKDAYS.indexOf(start);
        const endIndex = WEEKDAYS.indexOf(end);
        if (startIndex <= endIndex) {
          days = WEEKDAYS.slice(startIndex, endIndex + 1);
        } else {
          days = [
            ...WEEKDAYS.slice(startIndex),
            ...WEEKDAYS.slice(0, endIndex + 1),
          ];
        }
      }
    }

    if (days.length === 0) {
      days = DAY_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(
        ({ day }) => day,
      );
    }
  }

  if (days.length === 0) return null;

  const blocks: TimeBlock[] = [];
  if (/\bmanana(?:s)?\b/.test(text)) blocks.push("morning");
  if (/\btarde(?:s)?\b/.test(text)) blocks.push("afternoon");
  if (/\bnoche(?:s)?\b/.test(text)) blocks.push("evening");
  if (/todo\s+el\s+dia/.test(text)) {
    blocks.splice(0, blocks.length, ...TIME_BLOCKS);
  }

  return {
    days: WEEKDAYS.filter((day) => days.includes(day)),
    blocks,
  };
}

export function availabilityFrom(days: Weekday[], blocks: TimeBlock[]): WeeklyAvailability {
  const availability: WeeklyAvailability = {};
  for (const day of WEEKDAYS) {
    if (days.includes(day)) availability[day] = [...blocks];
  }
  return availability;
}

export { isWeekday, isTimeBlock };
