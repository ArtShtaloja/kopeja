import { cn } from '@/lib/utils';

/** The Kopeja cow-face mark (same drawing as the favicon). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('size-9 shrink-0', className)}>
      <rect width="64" height="64" rx="16" fill="currentColor" />
      <path
        d="M18 22c0-3 2-5 5-5l3 5h12l3-5c3 0 5 2 5 5 0 3-2 6-4 7v6c0 6-4 10-10 10h0c-6 0-10-4-10-10v-6c-2-1-4-4-4-7z"
        fill="#f6f0e3"
      />
      <circle cx="27" cy="34" r="2" fill="currentColor" />
      <circle cx="37" cy="34" r="2" fill="currentColor" />
      <ellipse cx="32" cy="43" rx="5" ry="3.5" fill="#c9a77c" />
    </svg>
  );
}

export function Logo({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={tone === 'dark' ? 'text-forest-700' : 'text-forest-700 [&>rect]:fill-[#f6f0e3] [&>path]:fill-[#1f4d36]'} />
      <span
        className={cn(
          'font-heading text-2xl font-semibold tracking-tight',
          tone === 'dark' ? 'text-forest-900' : 'text-cream-100',
        )}
      >
        Kopeja
      </span>
    </span>
  );
}
