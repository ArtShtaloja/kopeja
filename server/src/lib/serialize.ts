/** Helpers for converting between API strings and database values. */

/** Prisma returns @db.Date as a Date at UTC midnight. */
export function dateOut(d: Date | null | undefined): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

/** "YYYY-MM-DD" -> Date at UTC midnight; "" -> null. */
export function dateIn(s: string | null | undefined): Date | null {
  if (!s) return null;
  return new Date(`${s}T00:00:00.000Z`);
}

export function textIn(s: string | null | undefined): string | null {
  const t = (s ?? '').trim();
  return t === '' ? null : t;
}

export function moneyOut(d: { toNumber(): number } | null | undefined): number | null {
  return d ? d.toNumber() : null;
}

export function todayDate(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}
