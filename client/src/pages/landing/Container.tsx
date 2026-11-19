import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Page-width wrapper with a comfortable gutter on phones. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10', className)}>{children}</div>;
}
