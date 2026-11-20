import { cn } from '@/lib/utils';
import type { PhotoSource } from './images';

interface PhotoProps {
  photo: PhotoSource;
  alt: string;
  /** Tells the browser how wide the image is drawn, so it downloads the right variant. */
  sizes?: string;
  /** Above the fold: load right away instead of lazily. */
  priority?: boolean;
  className?: string;
}

/** A responsive, lazy-loaded photo. The width/height attributes reserve its space so the page never jumps. */
export function Photo({ photo, alt, sizes, priority = false, className }: PhotoProps) {
  return (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : undefined}
      className={cn('block', className)}
    />
  );
}

/** Small square photo next to a name (the name already says what it is, so it is hidden from screen readers). */
export function PhotoThumb({ photo, className }: { photo: PhotoSource; className?: string }) {
  return (
    <img
      src={photo.src}
      width={photo.width}
      height={photo.height}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={cn('shrink-0 rounded-lg object-cover ring-1 ring-black/5', className)}
    />
  );
}
