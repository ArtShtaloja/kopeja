import type { SVGProps } from 'react';

/** Cow head icon in the same style as lucide icons (24x24, 2px round stroke). */
export function CowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={24}
      height={24}
      aria-hidden="true"
      {...props}
    >
      <path d="M8 4.5c-1.2-.9-3-1-4.2-.2M16 4.5c1.2-.9 3-1 4.2-.2" />
      <path d="M6.6 8.2 3 7l.9 3.6 2.7.4M17.4 8.2 21 7l-.9 3.6-2.7.4" />
      <path d="M7.8 6.6C9.6 5.6 14.4 5.6 16.2 6.6L17.6 12c.1 1.8-.5 3.4-1.6 4.4V19a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 19v-2.6C6.900 15.400 6.300 13.800 6.400 12z" />
      <path d="M9.5 11v.01M14.5 11v.01M10.5 17v.01M13.5 17v.01" />
    </svg>
  );
}

/** Kopeja logo mark: a rounded green tile with a cow head. */
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-xl bg-forest-700 text-cream-100 shadow-soft ${className}`}
    >
      <CowIcon className="size-[62%]" />
    </span>
  );
}
