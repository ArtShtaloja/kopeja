import { sq } from '@kopeja/shared';

export type LayoutId = 'l24' | 'l12' | 'l65';

export interface LabelLayout {
  id: LayoutId;
  label: string;
  cols: number;
  rows: number;
  /** Label size in mm. */
  w: number;
  h: number;
  /** Height of one printed sheet in mm (a hair under A4's 297 mm, so a sheet never spills onto a second page). */
  sheetH: number;
  /** Space around the grid in mm. */
  padX: number;
  padY: number;
  /** QR code size in mm. */
  qr: number;
  /** Font sizes in mm. */
  tagFont: number;
  nameFont: number;
  smallFont: number;
  /** Small labels only carry the QR code and the ear tag. */
  compact: boolean;
}

export const PAGE_W_MM = 210;
export const MM_TO_PX = 96 / 25.4;

export const LAYOUTS: Record<LayoutId, LabelLayout> = {
  // 70 x 37 mm, 3 x 8 = the common 24-up A4 label sheet (no margins)
  l24: { id: 'l24', label: sq.print.layout.l24, cols: 3, rows: 8, w: 70, h: 37, sheetH: 296, padX: 0, padY: 0, qr: 29, tagFont: 4.3, nameFont: 3.4, smallFont: 2.4, compact: false },
  // 105 x 48 mm, 2 x 6
  l12: { id: 'l12', label: sq.print.layout.l12, cols: 2, rows: 6, w: 105, h: 48, sheetH: 288, padX: 0, padY: 0, qr: 39, tagFont: 6.2, nameFont: 4.6, smallFont: 3.1, compact: false },
  // 38 x 21 mm, 5 x 13, centered on the page
  l65: { id: 'l65', label: sq.print.layout.l65, cols: 5, rows: 13, w: 38, h: 21, sheetH: 296, padX: 10, padY: 11.5, qr: 17, tagFont: 2.4, nameFont: 2.2, smallFont: 1.8, compact: true },
};

export const LAYOUT_ORDER: LayoutId[] = ['l24', 'l12', 'l65'];
export const perPage = (l: LabelLayout) => l.cols * l.rows;
