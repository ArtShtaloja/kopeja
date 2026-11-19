import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A yellow cattle ear tag (vatha). It is the one recurring motif of the page:
 * logo area, process steps, the hero and the cow profile.
 */
export function EarTag({
  children,
  className,
  size = 'md',
}: {
  children: ReactNode;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const small = size === 'sm';
  return (
    <div
      className={cn(
        'relative inline-flex flex-col items-center bg-[oklch(0.87_0.155_95)] text-center ring-1 ring-white/50',
        small
          ? 'min-w-12 rounded-lg px-2.5 pt-5 pb-2 shadow-[0_2px_0_oklch(0.72_0.14_88),0_8px_14px_-6px_oklch(0.3_0.06_90/0.5)]'
          : 'min-w-[4.25rem] rounded-[1rem] px-4 pt-7 pb-3 shadow-[0_3px_0_oklch(0.72_0.14_88),0_12px_20px_-8px_oklch(0.3_0.06_90/0.5)]',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute left-1/2 -translate-x-1/2 rounded-full bg-[oklch(0.32_0.04_95/0.6)] shadow-[inset_0_1px_2px_oklch(0.1_0_0/0.6)]',
          small ? 'top-1.5 size-2' : 'top-2.5 size-3',
        )}
      />
      <span
        className={cn(
          'font-heading leading-none font-bold tracking-wide text-[oklch(0.26_0.03_95)]',
          small ? 'text-sm' : 'text-xl',
        )}
      >
        {children}
      </span>
    </div>
  );
}
