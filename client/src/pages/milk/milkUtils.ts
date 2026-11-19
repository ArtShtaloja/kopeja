/** "12,5" / "12.5" -> 12.5; "" -> null; invalid text -> NaN (so validation can flag it). */
export function parseDecimal(raw: string): number | null {
  const t = raw.trim().replace(',', '.');
  if (t === '') return null;
  if (!/^\d*\.?\d*$/.test(t) || t === '.') return Number.NaN;
  return Number(t);
}

/** 12.5 -> "12,5" (what the person sees and types). */
export function toInput(n: number | null | undefined): string {
  return n === null || n === undefined ? '' : String(n).replace('.', ',');
}

/** Integer text -> number; "" -> null; anything else -> NaN. */
export function parseInteger(raw: string): number | null {
  const t = raw.trim();
  if (t === '') return null;
  return /^\d+$/.test(t) ? Number(t) : Number.NaN;
}

export const isNum = (n: number | null): n is number => n !== null && !Number.isNaN(n);
