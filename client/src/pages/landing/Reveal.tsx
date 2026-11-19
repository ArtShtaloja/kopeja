import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useReveal } from './useReveal';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Delay in ms, handy for staggering siblings. */
  delay?: number;
}

/** Fades content in once it scrolls into view. Used sparingly, on groups rather than every block. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const { ref, visible } = useReveal<HTMLDivElement>(0.12);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${delay}ms` : '0ms' }}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
