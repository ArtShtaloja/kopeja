import { memo, useLayoutEffect, useRef, useState } from 'react';
import { sq } from '@kopeja/shared';
import { qrUrl } from '@/lib/queries';
import { MM_TO_PX, PAGE_W_MM, perPage, type LabelLayout } from './labelLayouts';

export interface PrintItem {
  key: string;
  kind: 'cow' | 'flock';
  id: number;
  /** Big line: the ear tag (cows) or the flock name. */
  title: string;
  /** Second line: the cow's name, or "Tufë". */
  subtitle: string | null;
  /** Cows that only have a placeholder tag. */
  temporary: boolean;
}

/** QR code size requested from the server (the small labels need fewer pixels). */
const qrSize = (layout: LabelLayout) => (layout.id === 'l65' ? 240 : 300);
export const itemQrUrl = (item: PrintItem, layout: LabelLayout) => qrUrl(item.kind, item.id, qrSize(layout));

const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, monospace";

interface LabelProps {
  item: PrintItem;
  layout: LabelLayout;
  farmName: string;
  onLoad: (url: string) => void;
  onError: (url: string) => void;
}

const Label = memo(function Label({ item, layout: l, farmName, onLoad, onError }: LabelProps) {
  const src = itemQrUrl(item, l);
  const pad = l.compact ? 1.2 : 3;
  const isFlock = item.kind === 'flock';
  return (
    <div
      className="kp-label"
      style={{
        width: '100%',
        height: '100%',
        padding: `${pad}mm`,
        display: 'flex',
        alignItems: 'center',
        gap: `${l.compact ? 1.2 : 2.5}mm`,
        boxSizing: 'border-box',
        overflow: 'hidden',
        color: '#111',
      }}
    >
      <img
        ref={(el) => {
          // A cached image can already be complete before React attached the load handler.
          if (el && el.complete && el.naturalWidth > 0) onLoad(src);
        }}
        src={src}
        alt=""
        loading="eager"
        decoding="async"
        width={Math.round(l.qr * MM_TO_PX)}
        height={Math.round(l.qr * MM_TO_PX)}
        onLoad={() => onLoad(src)}
        onError={() => onError(src)}
        style={{ width: `${l.qr}mm`, height: `${l.qr}mm`, flex: 'none', imageRendering: 'pixelated' }}
      />
      <div style={{ minWidth: 0, flex: 1, lineHeight: 1.15 }}>
        <div
          style={{
            fontFamily: isFlock ? undefined : MONO,
            fontWeight: 800,
            fontSize: `${isFlock ? l.tagFont * 0.82 : l.tagFont}mm`,
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: isFlock ? 3 : 2,
            overflow: 'hidden',
          }}
        >
          {item.title}
        </div>
        {!l.compact && item.subtitle && (
          <div style={{ fontSize: `${l.nameFont}mm`, fontWeight: 600, marginTop: '0.6mm', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.subtitle}
          </div>
        )}
        {!l.compact && (
          <div style={{ fontSize: `${l.smallFont}mm`, color: '#6b7566', marginTop: '0.8mm', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {item.temporary ? sq.print.label.temporaryTag : farmName}
          </div>
        )}
      </div>
    </div>
  );
});

interface SheetProps {
  items: PrintItem[];
  layout: LabelLayout;
  farmName: string;
  onLoad: (url: string) => void;
  onError: (url: string) => void;
}

/** The CSS that makes the printed result exactly A4 sheets of labels (and hides the app around them). */
export function printCss(layout: LabelLayout): string {
  return `
@page { size: A4; margin: 0; }
@media print {
  html, body { background: #fff !important; }
  aside, header, nav, [data-sonner-toaster], [data-print-hide] { display: none !important; }
  main { margin: 0 !important; padding: 0 !important; }
  main > div { max-width: none !important; margin: 0 !important; }
  .kp-sheet-area { padding: 0 !important; margin: 0 !important; background: transparent !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
  .kp-page-wrap {
    width: ${PAGE_W_MM}mm !important; height: ${layout.sheetH}mm !important; margin: 0 !important; overflow: hidden !important;
    box-shadow: none !important; border-radius: 0 !important; background: #fff !important;
    break-after: page; page-break-after: always; break-inside: avoid;
  }
  .kp-page-wrap:last-child { break-after: auto; page-break-after: auto; }
  .kp-page { transform: none !important; }
  .kp-label { border-color: transparent !important; }
}`;
}

/** Pages of labels: scaled to fit the screen as a preview, true A4 size when printing. */
export const LabelSheet = memo(function LabelSheet({ items, layout, farmName, onLoad, onError }: SheetProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pageWpx = PAGE_W_MM * MM_TO_PX;
  const pageHpx = layout.sheetH * MM_TO_PX;
  const scale = width > 0 ? Math.min(1, width / pageWpx) : 1;
  const size = perPage(layout);
  const pages: PrintItem[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));

  return (
    <div ref={holder} className="flex flex-col items-center gap-4 print:gap-0">
      {pages.map((pageItems, p) => (
        <div
          key={p}
          className="kp-page-wrap overflow-hidden rounded-md bg-white shadow-lift"
          style={{ width: pageWpx * scale, height: pageHpx * scale }}
          data-page={p + 1}
        >
          <div
            className="kp-page"
            style={{
              width: `${PAGE_W_MM}mm`,
              height: `${layout.sheetH}mm`,
              padding: `${layout.padY}mm ${layout.padX}mm`,
              boxSizing: 'border-box',
              display: 'grid',
              gridTemplateColumns: `repeat(${layout.cols}, ${layout.w}mm)`,
              gridTemplateRows: `repeat(${layout.rows}, ${layout.h}mm)`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              background: '#fff',
            }}
          >
            {pageItems.map((item) => (
              <div key={item.key} style={{ border: '0.25mm dashed #cfc8b6', boxSizing: 'border-box' }} className="kp-label">
                <Label item={item} layout={layout} farmName={farmName} onLoad={onLoad} onError={onError} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
});
