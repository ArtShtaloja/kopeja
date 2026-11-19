import { sq } from './i18n/sq';
/**
 * All "today" logic uses the farm's time zone (Kosovo = Europe/Belgrade), never the
 * computer's or phone's own zone. Dates travel as "YYYY-MM-DD" strings.
 */

export const FARM_TZ = 'Europe/Belgrade';

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: FARM_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});

export interface FarmParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 0 = Sunday */
  weekday: number;
}

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Calendar date and clock time in the farm time zone. */
export function farmParts(now: Date = new Date()): FarmParts {
  const p: Record<string, string> = {};
  for (const part of partsFormat.formatToParts(now)) p[part.type] = part.value;
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    weekday: WEEKDAY_INDEX[p.weekday ?? 'Sun'] ?? 0,
  };
}

/** Today's date in Europe/Belgrade as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const { year, month, day } = farmParts(now);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Adds (or subtracts) calendar days to an ISO date. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Whole days from `fromIso` to `toIso` (positive when `toIso` is later). */
export function diffDays(fromIso: string, toIso: string): number {
  const a = fromIso.slice(0, 10).split('-').map(Number) as [number, number, number];
  const b = toIso.slice(0, 10).split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86_400_000);
}

/** Iterates every date from `fromIso` to `toIso`, inclusive. */
export function eachDay(fromIso: string, toIso: string): string[] {
  const out: string[] = [];
  for (let d = fromIso; d <= toIso; d = addDays(d, 1)) out.push(d);
  return out;
}

/** "03.12.2026 14:05" in the farm time zone, from any ISO timestamp. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return sq.common.dash;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return sq.common.dash;
  const p = farmParts(d);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(p.day)}.${pad(p.month)}.${p.year} ${pad(p.hour)}:${pad(p.minute)}`;
}
