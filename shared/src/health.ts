import { addDays } from './time';
import type { WithdrawalProduct } from './enums';

/** Last day on which the product must not be sold: record date + withdrawal days. */
export function withdrawalUntil(recordDateIso: string, days: number | null | undefined): string | null {
  if (days === null || days === undefined || !Number.isFinite(days) || days <= 0) return null;
  return addDays(recordDateIso, days);
}

/** True while `until` has not passed (the end date itself still counts as withdrawal). */
export function isWithdrawalActive(until: string | null | undefined, todayIso: string): boolean {
  return !!until && until >= todayIso;
}

/**
 * Identifies "the same vaccine" when looking for the previous dose:
 * by template when one is set, otherwise by the trimmed, lower-cased name.
 */
export function vaccineKey(templateId: number | null | undefined, name: string | null | undefined): string | null {
  if (templateId) return `t:${templateId}`;
  const n = (name ?? '').trim().toLowerCase();
  return n ? `n:${n}` : null;
}

export function withdrawalSentence(product: WithdrawalProduct, untilDisplay: string): string {
  const what = product === 'MILK' ? 'qumështin' : product === 'EGGS' ? 'vezët' : 'mishin';
  return `Mos e shit ${what} deri më ${untilDisplay}`;
}
