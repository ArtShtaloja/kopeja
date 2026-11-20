import { sq } from '@kopeja/shared';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { Furrows } from './Furrows';
import { PHOTOS } from './images';
import { Photo } from './Photo';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

/** A small label pinned to a photo. */
function Caption({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        'absolute rounded-full bg-forest-950/70 px-3 py-1.5 text-xs font-semibold text-cream-50 backdrop-blur-sm',
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * The real farm: an aerial view, the yard at night and the farm's logo. On phones the three tiles sit in a
 * tidy grid; from the lg breakpoint on they overlap like a pinned-up collage.
 */
export default function Farm() {
  const t = sq.landing.farm;
  const tile = 'relative overflow-hidden rounded-[1.5rem] shadow-lift ring-1 ring-white/10';

  return (
    <section id={SECTIONS.farm} className="relative scroll-mt-20 overflow-hidden bg-forest-800 py-20 text-cream-100 sm:py-28">
      <Furrows className="text-forest-600/25" />
      <Container className="relative grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
        <Reveal className="max-w-md">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-cream-50 sm:text-5xl">{t.title}</h2>
          <p className="mt-5 text-lg leading-relaxed text-cream-100/85">{t.intro}</p>
          <p className="mt-4 text-[1.02rem] leading-relaxed text-cream-100/70">{t.text}</p>
          <p className="mt-8 flex items-center gap-3 text-sm text-cream-100/60">
            <span aria-hidden className="h-px w-8 bg-earth-300/70" />
            {t.credit}
          </p>
        </Reveal>

        <Reveal delay={120} className="min-w-0">
          <div className="grid max-w-2xl grid-cols-2 gap-3 sm:gap-4 lg:relative lg:block lg:h-[31rem] lg:max-w-none">
            <div className={cn(tile, 'col-span-2 aspect-[4/3] lg:absolute lg:top-0 lg:left-0 lg:w-[80%]')}>
              <Photo
                photo={PHOTOS.aerial}
                alt={sq.landing.images.aerial}
                sizes="(min-width: 1024px) 44vw, (min-width: 640px) 36rem, 92vw"
                className="size-full object-cover"
              />
              <Caption className="top-3 left-3">{t.captions.aerial}</Caption>
            </div>

            <div className={cn(tile, 'aspect-square lg:absolute lg:right-0 lg:bottom-0 lg:aspect-[4/5] lg:w-[38%]')}>
              <Photo
                photo={PHOTOS.night}
                alt={sq.landing.images.night}
                sizes="(min-width: 1024px) 20vw, 45vw"
                className="size-full object-cover object-[62%_50%]"
              />
              <Caption className="bottom-3 left-3">{t.captions.night}</Caption>
            </div>

            {/* The logo's own gold background is the card, so there is no seam. */}
            <div
              className={cn(
                tile,
                'aspect-square ring-2 ring-cream-100/80 lg:absolute lg:bottom-6 lg:left-6 lg:w-[30%] lg:rounded-[1.25rem]',
              )}
            >
              <Photo photo={PHOTOS.logo} alt={sq.landing.images.logo} sizes="(min-width: 1024px) 14vw, 45vw" className="size-full object-cover" />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
