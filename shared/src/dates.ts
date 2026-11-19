/**
 * Date helpers. All dates travel as ISO "YYYY-MM-DD" strings and are shown as DD.MM.YYYY.
 * Dates are treated as calendar dates (no time zone).
 */

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(s: string): boolean {
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

/** Today's date in the local time zone as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** "2024-03-05" (or a full ISO timestamp) -> "05.03.2024". Returns "—" for empty values. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const m = ISO_RE.exec(value.slice(0, 10));
  if (!m) return '—';
  return `${m[3]}.${m[2]}.${m[1]}`;
}

/** "05.03.2024" -> "2024-03-05", or null when the text is not a valid date. */
export function parseDisplayDate(text: string): string | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`;
  return isValidIsoDate(iso) ? iso : null;
}

export interface Age {
  years: number;
  months: number;
  days: number;
}

/** Calendar age between an ISO birth date and a reference day (default: today). */
export function calcAge(birthIso: string, now: Date = new Date()): Age | null {
  const m = ISO_RE.exec(birthIso.slice(0, 10));
  if (!m) return null;
  const by = Number(m[1]);
  const bm = Number(m[2]);
  const bd = Number(m[3]);
  const ny = now.getFullYear();
  const nm = now.getMonth() + 1;
  const nd = now.getDate();

  let years = ny - by;
  let months = nm - bm;
  let days = nd - bd;
  if (days < 0) {
    months -= 1;
    // days in the month before the current one
    days += new Date(ny, nm - 1, 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null; // birth date in the future
  return { years, months, days };
}

/** Albanian age text, e.g. "2 vjeç 3 muaj", "7 muaj", "12 ditë". Returns "—" if unknown. */
export function formatAge(birthIso: string | null | undefined, now: Date = new Date()): string {
  if (!birthIso) return '—';
  const age = calcAge(birthIso, now);
  if (!age) return '—';
  const { years, months, days } = age;
  if (years > 0) {
    return months > 0 ? `${years} vjeç ${months} muaj` : `${years} vjeç`;
  }
  if (months > 0) return `${months} muaj`;
  return days === 1 ? '1 ditë' : `${days} ditë`;
}

/** Formats a number as euros: 1250.5 -> "1.250,50 €". */
export function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n)) return '—';
  return `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

/** Formats a count with Albanian thousands separators: 12000 -> "12.000". */
export function formatNumber(n: number): string {
  return n.toLocaleString('de-DE');
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${d.getFullYear()} ${hh}:${mi}`;
}
