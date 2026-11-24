import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const STORE_TZ = "America/Argentina/Buenos_Aires";

export interface Slot {
  start: string;
  end: string;
  label: string;
}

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

export function buildSlots(
  dateISO: string,
  durationMinutes: number,
  startHour = 9,
  endHour = 18,
): Slot[] {
  const slots: Slot[] = [];
  const duration = Math.max(15, durationMinutes);

  for (
    let minutes = startHour * 60;
    minutes + duration <= endHour * 60;
    minutes += duration
  ) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mins = String(minutes % 60).padStart(2, "0");
    const start = fromZonedTime(`${dateISO}T${hours}:${mins}:00`, STORE_TZ);
    const end = new Date(start.getTime() + duration * 60_000);

    slots.push({
      start: start.toISOString(),
      end: end.toISOString(),
      label: `${hours}:${mins}`,
    });
  }

  return slots;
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
