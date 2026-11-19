import { eggEntriesSchema, sq } from '@kopeja/shared';
import { isNum } from '@/pages/milk/milkUtils';

const t = sq.eggs;
const itemSchema = eggEntriesSchema.shape.entries.element;

/** True when the total is empty and the broken field is empty or 0: the row holds no entry. */
export function isEmptyEggRow(pt: number | null, pb: number | null): boolean {
  return pt === null && (pb === null || pb === 0);
}

/** Validation message for one flock's two fields, or undefined when fine (or both empty). */
export function validateEggRow(pt: number | null, pb: number | null): string | undefined {
  // Both fields empty (or only a leftover "0" in the broken field) means "no entry for this day".
  if (isEmptyEggRow(pt, pb)) return undefined;
  if (pt === null) return t.entry.needTotal;
  const parsed = itemSchema.safeParse({ flockId: 1, eggsTotal: pt, eggsBroken: pb ?? 0 });
  if (!parsed.success) return parsed.error.issues[0]?.message;
  if ((pb ?? 0) > pt) return t.entry.brokenTooMany;
  return undefined;
}

/** Eggs per hen in percent (e.g. 87.5), or null when it cannot be calculated. */
export function layingRate(total: number | null, hens: number): number | null {
  return isNum(total) && hens > 0 ? Math.round((total / hens) * 1000) / 10 : null;
}

export function rateHint(rate: number): { label: string; tone: string } {
  if (rate >= 80) return { label: t.hint.high, tone: 'text-forest-600' };
  if (rate >= 60) return { label: t.hint.medium, tone: 'text-earth-600' };
  return { label: t.hint.low, tone: 'text-destructive' };
}
