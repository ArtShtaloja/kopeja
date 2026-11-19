import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { formatDateTime, sq } from '@kopeja/shared';

const require = createRequire(import.meta.url);
const fontsDir = path.join(path.dirname(require.resolve('@fontsource/noto-sans/package.json')), 'files');

export const COLORS = { green: '#1f4d36', greenLight: '#e8f1ec', cream: '#f6f0e3', text: '#26331f', muted: '#6b7566', line: '#d9d2c0', red: '#b42318' };
const MARGIN = 48;

/** Report document with an embedded Unicode font, so Albanian letters (ë, ç, Ë, Ç) and the € sign display correctly. */
export class Report {
  doc: InstanceType<typeof PDFDocument>;

  constructor(title: string, private farmName: string) {
    this.doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true, info: { Title: title, Author: farmName || sq.common.brand, Creator: sq.common.brand } });
    this.doc.registerFont('Sans', fs.readFileSync(path.join(fontsDir, 'noto-sans-latin-400-normal.woff')));
    this.doc.registerFont('Sans-Bold', fs.readFileSync(path.join(fontsDir, 'noto-sans-latin-700-normal.woff')));
    this.doc.font('Sans').fontSize(10).fillColor(COLORS.text);
  }

  get width() {
    return this.doc.page.width - MARGIN * 2;
  }

  get bottom() {
    return this.doc.page.height - MARGIN - 20;
  }

  /** Farm name, report title and creation date at the top of the first page. */
  header(subtitle: string) {
    const { doc } = this;
    doc.rect(0, 0, doc.page.width, 78).fill(COLORS.green);
    doc.fillColor('#ffffff').font('Sans-Bold').fontSize(18).text(this.farmName || sq.common.brand, MARGIN, 20, { width: this.width - 150 });
    doc.font('Sans').fontSize(10).fillColor('#cfe3d6').text(subtitle, MARGIN, 46, { width: this.width - 150 });
    doc.font('Sans').fontSize(9).fillColor('#ffffff').text(sq.common.report.pdf.createdOn(formatDateTime(new Date().toISOString())), doc.page.width - MARGIN - 150, 24, { width: 150, align: 'right' });
    doc.fillColor(COLORS.text);
    doc.y = 96;
    doc.x = MARGIN;
  }

  ensureSpace(height: number) {
    if (this.doc.y + height > this.bottom) {
      this.doc.addPage();
      this.doc.y = MARGIN;
    }
  }

  title1(text: string) {
    this.ensureSpace(50);
    this.doc.moveDown(0.6);
    this.doc.font('Sans-Bold').fontSize(13).fillColor(COLORS.green).text(text, MARGIN, this.doc.y);
    const y = this.doc.y + 2;
    this.doc.moveTo(MARGIN, y).lineTo(MARGIN + this.width, y).lineWidth(1).strokeColor(COLORS.line).stroke();
    this.doc.y = y + 8;
    this.doc.font('Sans').fontSize(10).fillColor(COLORS.text);
  }

  note(text: string) {
    this.doc.font('Sans').fontSize(9.5).fillColor(COLORS.muted).text(text, MARGIN, this.doc.y, { width: this.width });
    this.doc.fillColor(COLORS.text);
    this.doc.moveDown(0.4);
  }

  /** Two-column label / value grid. */
  facts(items: [string, string | null | undefined][], left = MARGIN, width = this.width, cols = 2) {
    const colW = width / cols;
    const rows = Math.ceil(items.length / cols);
    const startY = this.doc.y;
    let maxY = startY;
    items.forEach(([label, value], i) => {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const x = left + col * colW;
      const y = startY + row * 30;
      this.doc.font('Sans').fontSize(8).fillColor(COLORS.muted).text(label.toUpperCase(), x, y, { width: colW - 10 });
      this.doc.font('Sans-Bold').fontSize(10).fillColor(COLORS.text).text(value && String(value).trim() ? String(value) : '—', x, y + 10, { width: colW - 10, height: 16, ellipsis: true });
      maxY = Math.max(maxY, y + 30);
    });
    this.doc.y = maxY;
    this.doc.x = MARGIN;
  }

  /** Simple table with a header row, zebra rows and page breaks (the header repeats). */
  table(columns: { header: string; width: number; align?: 'left' | 'right' }[], rows: (string | number | null | undefined)[][]) {
    const total = columns.reduce((s, c) => s + c.width, 0);
    const scale = this.width / total;
    const widths = columns.map((c) => c.width * scale);
    const drawHeader = () => {
      const y = this.doc.y;
      this.doc.rect(MARGIN, y, this.width, 20).fill(COLORS.greenLight);
      let x = MARGIN;
      columns.forEach((c, i) => {
        this.doc.font('Sans-Bold').fontSize(8.5).fillColor(COLORS.green).text(c.header, x + 4, y + 6, { width: widths[i]! - 8, align: c.align ?? 'left' });
        x += widths[i]!;
      });
      this.doc.y = y + 22;
    };
    this.ensureSpace(50);
    drawHeader();
    rows.forEach((row, ri) => {
      this.doc.font('Sans').fontSize(9);
      const heights = row.map((cell, i) => this.doc.heightOfString(cell === null || cell === undefined || cell === '' ? '—' : String(cell), { width: widths[i]! - 8 }));
      const h = Math.max(16, ...heights) + 6;
      if (this.doc.y + h > this.bottom) {
        this.doc.addPage();
        this.doc.y = MARGIN;
        drawHeader();
      }
      const y = this.doc.y;
      if (ri % 2 === 1) this.doc.rect(MARGIN, y, this.width, h).fill('#faf7ef');
      let x = MARGIN;
      row.forEach((cell, i) => {
        this.doc.font('Sans').fontSize(9).fillColor(COLORS.text).text(cell === null || cell === undefined || cell === '' ? '—' : String(cell), x + 4, y + 3, {
          width: widths[i]! - 8,
          align: columns[i]!.align ?? 'left',
        });
        x += widths[i]!;
      });
      this.doc.y = y + h;
    });
    this.doc.moveDown(0.5);
    this.doc.x = MARGIN;
  }

  empty(text: string) {
    this.note(text);
  }

  /** Adds "Kopeja · page X of Y" to every page, then ends the document. */
  finish() {
    const range = this.doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      this.doc.switchToPage(range.start + i);
      // The footer sits inside the bottom margin; without this pdfkit would add a blank page for it.
      this.doc.page.margins.bottom = 0;
      const y = this.doc.page.height - MARGIN + 8;
      this.doc.font('Sans').fontSize(8).fillColor(COLORS.muted);
      this.doc.text(sq.common.report.pdf.footerBrand(this.farmName || ''), MARGIN, y, { width: this.width / 2, lineBreak: false });
      this.doc.text(sq.common.report.pdf.page(i + 1, range.count), MARGIN + this.width / 2, y, { width: this.width / 2, align: 'right', lineBreak: false });
    }
    this.doc.end();
  }
}
