import type { LucideIcon } from 'lucide-react';
import { BookX, CalendarX, FolderX } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { Reveal } from './Reveal';

interface SlipProps {
  icon: LucideIcon;
  title: string;
  text: string;
  scribble: string;
  className?: string;
}

/** A scrap of ruled notebook paper: the "chaos" half of the page's story. */
function Slip({ icon: Icon, title, text, scribble, className }: SlipProps) {
  return (
    <div
      className={cn(
        'relative rounded-md bg-[oklch(0.992_0.012_95)] py-7 pr-6 pl-16 shadow-[0_1px_0_oklch(0.82_0.03_85),0_16px_26px_-16px_oklch(0.3_0.05_60/0.5)]',
        className,
      )}
      style={{
        backgroundImage:
          'repeating-linear-gradient(to bottom, transparent 0 27px, oklch(0.86 0.05 235 / 0.6) 27px 28px)',
      }}
    >
      <span aria-hidden className="absolute -top-2.5 left-1/2 h-6 w-20 -translate-x-1/2 -rotate-3 bg-[oklch(0.9_0.07_90/0.75)]" />
      <span aria-hidden className="absolute inset-y-0 left-12 w-px bg-[oklch(0.68_0.13_25/0.55)]" />
      <Icon aria-hidden className="absolute top-7 left-3 size-6 text-earth-600" strokeWidth={1.8} />
      <h3 className="text-[1.35rem] leading-7 font-semibold text-forest-900">{title}</h3>
      <p className="mt-0 text-[1.02rem] leading-7 text-forest-900/80">{text}</p>
      <p aria-hidden className="font-heading text-[1rem] leading-7 text-forest-800/50 line-through decoration-2">
        {scribble}
      </p>
    </div>
  );
}

const SLIP_ICONS = [BookX, CalendarX, FolderX] as const;
const SLIP_CLASSES = ['-rotate-[1.2deg] lg:mr-12', 'rotate-[1deg] lg:ml-12', '-rotate-[0.8deg] lg:mr-6'] as const;

export default function Problem() {
  const t = sq.landing.problem;
  return (
    <section className="overflow-hidden bg-cream-200 py-20 sm:py-28">
      <Container className="grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="max-w-md lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            {t.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/75">{t.intro}</p>
          <p className="mt-5 text-lg leading-relaxed font-medium text-forest-800">{t.solution}</p>
        </div>

        <Reveal className="flex min-w-0 flex-col gap-8">
          {t.slips.map((slip, i) => (
            <Slip
              key={slip.title}
              icon={SLIP_ICONS[i]!}
              title={slip.title}
              text={slip.text}
              scribble={slip.scribble}
              className={SLIP_CLASSES[i]}
            />
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
