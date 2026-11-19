import { addDays, todayIso } from '@kopeja/shared';

/** Date string `n` days from today in the farm time zone (negative = past). */
export const iso = (n: number): string => addDays(todayIso(), n);

/** Same as `iso` but as a Date at UTC midnight, ready for @db.Date columns. */
export const dateOf = (n: number): Date => new Date(`${iso(n)}T00:00:00.000Z`);

export interface SeedCtx {
  userId: number;
  /** Cow ids by name, e.g. ctx.cows.get('Bardha'). */
  cows: Map<string, number>;
  /** Flock ids in creation order: [eggs layers, broilers, local hens]. */
  flockIds: number[];
  locs: Map<string, number>;
  /** `npm run seed -- --large` */
  large: boolean;
}

/** Tiny valid PDF with one line of (ASCII) text, used for demo documents. */
export function minimalPdf(text: string): Buffer {
  const safe = text.replace(/[^\x20-\x7e]/g, '?').replace(/[()\\]/g, '');
  const content = `BT /F1 22 Tf 60 740 Td (${safe}) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}
