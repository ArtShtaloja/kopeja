import { addDays, sq } from '@kopeja/shared';

/** Colors for SVG charts (brand palette; literal oklch values work in SVG attributes). */
export const CHART = {
  forest: 'oklch(0.5 0.1 158)',
  forestSoft: 'oklch(0.76 0.085 156)',
  earth: 'oklch(0.66 0.09 62)',
  earthSoft: 'oklch(0.82 0.06 70)',
  amber: 'oklch(0.76 0.13 85)',
  red: 'oklch(0.58 0.2 27)',
  grid: 'oklch(0.9 0.02 85)',
  axis: 'oklch(0.5 0.03 110)',
  cursor: 'oklch(0.9 0.02 85 / 0.5)',
} as const;

export type RangeDays = 30 | 90 | 365;
export const RANGES: RangeDays[] = [30, 90, 365];

/** 1234.5 -> "1.234,5" (Albanian number format). */
export function fmt(n: number | null | undefined, decimals = 1): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return sq.common.dash;
  return n.toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

export function fmtInt(n: number | null | undefined): string {
  return fmt(n, 0);
}

/** "2026-11-19" -> "19.11" (short axis label). */
export function shortDate(iso: string): string {
  return `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;
}

/** "2026-11" -> "Nëntor 2026". */
export function monthLabel(key: string, months: readonly string[]): string {
  const [y, m] = key.split('-');
  return `${months[Number(m) - 1] ?? ''} ${y}`;
}

/** "2026-11" -> "Nën 26" (short axis label). */
export function shortMonthLabel(key: string, months: readonly string[]): string {
  const [y, m] = key.split('-');
  return `${(months[Number(m) - 1] ?? '').slice(0, 3)} ${String(y).slice(2)}`;
}

/** First day of a range that ends today (inclusive). */
export function rangeFrom(days: number, todayIso: string): string {
  return addDays(todayIso, -(days - 1));
}

export function signed(n: number, decimals = 1): string {
  const s = fmt(Math.abs(n), decimals);
  return n > 0 ? `+${s}` : n < 0 ? `−${s}` : s;
}
