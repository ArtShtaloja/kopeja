import { useState, type ComponentType, type SVGProps } from 'react';
import { CowIcon } from '@/components/icons';

interface Props {
  src: string | null;
  alt: string;
  className?: string;
  Fallback?: ComponentType<SVGProps<SVGSVGElement>>;
}

/** Protected image with a tidy placeholder when there is no photo (or it fails to load). */
export function PhotoThumb({ src, alt, className = 'size-14', Fallback = CowIcon }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-cream-200 text-earth-400 ${className}`}
    >
      {src && !failed ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <Fallback className="size-1/2" />
      )}
    </span>
  );
}
