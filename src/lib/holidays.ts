const FIXED_HOLIDAYS = [
  "01-01", // Año Nuevo
  "03-24", // Día Nacional de la Memoria
  "04-02", // Malvinas Argentinas
  "05-01", // Día del Trabajador
  "05-25", // Revolución de Mayo
  "06-20", // Belgrano
  "07-09", // Independencia
  "08-17", // San Martín
  "10-12", // Diversidad Cultural
  "11-20", // Soberanía Nacional
  "12-08", // Inmaculada Concepción
  "12-25", // Navidad
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Algoritmo gregoriano de Meeus/Jones/Butcher. */
function easterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function shift(dateISO: string, days: number): string {
  const date = new Date(`${dateISO}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const cache = new Map<number, Set<string>>();

/** Feriados nacionales argentinos (fijos y móviles) para un año. */
export function argentineHolidays(year: number): Set<string> {
  const cached = cache.get(year);
  if (cached) return cached;

  const holidays = new Set<string>();
  for (const fixed of FIXED_HOLIDAYS) {
    holidays.add(`${year}-${fixed}`);
  }

  const easter = easterSunday(year);
  const easterISO = toISO(year, easter.month, easter.day);
  // Carnaval (lunes y martes) y Viernes Santo.
  holidays.add(shift(easterISO, -48));
  holidays.add(shift(easterISO, -47));
  holidays.add(shift(easterISO, -2));

  cache.set(year, holidays);
  return holidays;
}

/** Indica si una fecha ISO (yyyy-MM-dd) es feriado nacional argentino. */
export function isArgentineHoliday(dateISO: string): boolean {
  const year = Number.parseInt(dateISO.slice(0, 4), 10);
  if (!Number.isFinite(year)) return false;
  return argentineHolidays(year).has(dateISO);
}
