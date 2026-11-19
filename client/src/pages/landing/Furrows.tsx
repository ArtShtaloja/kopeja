import { cn } from '@/lib/utils';

/** Wavy plough-furrow lines used as a quiet texture on dark panels. Colour comes from `currentColor`. */
export function Furrows({ className, lines = 17 }: { className?: string; lines?: number }) {
  const paths = Array.from({ length: lines }, (_, i) => {
    const y = 18 + i * 36;
    const a = 12 + (i % 4) * 5;
    const s = i % 2 === 0 ? 1 : -1;
    return `M-20 ${y} C 160 ${y - a * s}, 330 ${y + a * s}, 500 ${y} S 830 ${y - a * s}, 1040 ${y}`;
  });
  return (
    <svg
      viewBox="0 0 1000 600"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 size-full', className)}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
