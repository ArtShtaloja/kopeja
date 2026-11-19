import { z } from 'zod';
import '../zod-sq';
import { isValidIsoDate } from '../dates';

/** Short free-text field. Empty string means "not set". */
export const text = (max: number) =>
  z.string().trim().max(max, `Mund të ketë më së shumti ${max} shkronja`);

/** ISO date "YYYY-MM-DD" that must be present. */
export const requiredDate = (message = 'Shkruani një datë të vlefshme') =>
  z.string().refine((s) => isValidIsoDate(s), message);

/** ISO date or empty string. */
export const optionalDate = z
  .string()
  .refine((s) => s === '' || isValidIsoDate(s), 'Shkruani një datë të vlefshme');

/** Money typed by a person: "" or "1250" or "1250,50" or "1250.5". */
export const moneyText = z
  .string()
  .trim()
  .refine(
    (s) => s === '' || /^\d{1,7}([.,]\d{1,2})?$/.test(s),
    'Shkruani një shumë të vlefshme, p.sh. 1250 ose 1250,50',
  );

/** "" -> null, "1250,5" -> 1250.5 */
export function parseMoney(s: string): number | null {
  const t = s.trim();
  if (t === '') return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export const idOrNull = z.number().int().positive().nullable();

export const idParam = z.coerce.number().int().positive();

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

export const sortOrder = z.enum(['asc', 'desc']).default('asc');
