import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { sq } from '@kopeja/shared';
import { cn } from '@/lib/utils';
import { EarTag } from './EarTag';
import { LaptopDashboard, PhoneDashboard } from './MiniDashboard';

/**
 * Renders children at a fixed design size and scales them to fill the parent's width.
 * This keeps the pixel-perfect dashboard identical at every screen size.
 */
function Scaled({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / width);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={wrap} className="relative w-full" style={{ aspectRatio: `${width} / ${height}` }}>
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{ width, height, transform: `scale(${scale ?? 0})`, visibility: scale === null ? 'hidden' : 'visible' }}
      >
        {children}
      </div>
    </div>
  );
}

/** Laptop, designed at 1040 x 624. */
function Laptop() {
  return (
    <div className="relative h-[624px] w-[1040px]">
      <div className="absolute top-0 left-[40px] h-[604px] w-[960px] rounded-t-[22px] bg-[#16231c] p-3 shadow-[0_30px_60px_-20px_oklch(0.15_0.04_158/0.8)]">
        <span className="absolute top-[4px] left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-black/60" />
        <div className="h-[580px] w-[936px] overflow-hidden rounded-[10px]">
          <LaptopDashboard />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 h-[20px] w-[1040px] rounded-b-[18px] bg-gradient-to-b from-[#d6d9d1] to-[#a7aca3] shadow-[0_18px_30px_-12px_oklch(0.15_0.04_158/0.7)]">
        <span className="absolute top-0 left-1/2 h-[6px] w-[160px] -translate-x-1/2 rounded-b-xl bg-[#8d928a]" />
      </div>
    </div>
  );
}

/** Phone, designed at 292 x 602. */
function Phone() {
  return (
    <div className="relative h-[602px] w-[292px] rounded-[46px] bg-[#16231c] p-[11px] shadow-[0_30px_60px_-18px_oklch(0.12_0.04_158/0.9)] ring-1 ring-white/10">
      <span className="absolute top-[110px] -right-[3px] h-14 w-[3px] rounded-r bg-[#0f1a14]" />
      <span className="absolute top-[170px] -left-[3px] h-10 w-[3px] rounded-l bg-[#0f1a14]" />
      <div className="relative h-[580px] w-[270px] overflow-hidden rounded-[36px] bg-background">
        <PhoneDashboard />
        <span className="absolute top-[11px] left-1/2 h-[22px] w-[82px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  );
}

/** Laptop with a phone overlapping its lower-left corner, plus a loose ear tag. */
export function DeviceCluster({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label={sq.landing.mock.deviceLabel}
      className={cn('relative w-full', className)}
      style={{ aspectRatio: '1 / 0.8' }}
    >
      <div aria-hidden className="kp-rise absolute top-0 right-0 w-[91%]" style={{ ['--kp-delay' as string]: '200ms' }}>
        <Scaled width={1040} height={624}>
          <Laptop />
        </Scaled>
      </div>
      <div aria-hidden className="kp-rise absolute bottom-0 left-0 z-10 w-[27%]" style={{ ['--kp-delay' as string]: '420ms' }}>
        <Scaled width={292} height={602}>
          <Phone />
        </Scaled>
      </div>
      <div
        aria-hidden
        className="kp-rise absolute right-[3%] bottom-[2%] z-20 rotate-[9deg] scale-[0.8] sm:scale-100"
        style={{ ['--kp-delay' as string]: '700ms' }}
      >
        <EarTag className="min-w-20">0412</EarTag>
      </div>
    </div>
  );
}
