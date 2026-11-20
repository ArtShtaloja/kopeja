import type { LucideIcon } from 'lucide-react';
import { Bird, ClipboardList, Egg, Syringe, Users, Warehouse } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Container } from './Container';
import { PHOTOS } from './images';
import { PhotoThumb } from './Photo';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

const TRACKED_ICONS: LucideIcon[] = [Bird, Users, ClipboardList, Egg, Syringe, Warehouse];

/** Daily egg counts of the decorative chart (Monday to Sunday). */
const EGG_VALUES = [318, 325, 331, 322, 340, 336, 329];
const MORTALITY_COUNTS = [2, 1, 3];

/** Decorative flock profile: current count, egg output and the mortality log. */
function FlockCard() {
  const c = sq.landing.chickens.card;
  return (
    <div className="rounded-[1.75rem] bg-card p-5 text-card-foreground shadow-lift ring-1 ring-black/5 sm:p-6">
      <div className="flex items-center gap-4">
        <PhotoThumb photo={PHOTOS.flock} className="size-14 rounded-xl" />
        <div className="min-w-0">
          <div className="font-heading text-2xl leading-none font-semibold text-forest-900">{c.name}</div>
          <div className="mt-1.5 text-sm text-muted-foreground">{c.meta}</div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-forest-50 p-4">
          <div className="text-sm text-muted-foreground">{c.currentLabel}</div>
          <div className="font-heading text-4xl leading-tight font-semibold text-forest-800">414</div>
          <div className="text-xs text-muted-foreground">{c.currentNote}</div>
        </div>
        <div className="rounded-2xl bg-earth-100 p-4">
          <div className="text-sm text-muted-foreground">{c.deadLabel}</div>
          <div className="font-heading text-4xl leading-tight font-semibold text-earth-700">6</div>
          <div className="text-xs text-muted-foreground">{c.deadNote}</div>
        </div>
      </div>

      <div className="mt-5">
        <div className="text-sm font-semibold text-forest-900">{c.eggsTitle}</div>
        <div className="mt-3 flex h-28 items-end gap-2" aria-hidden>
          {EGG_VALUES.map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[10px] font-semibold text-forest-800">{v}</span>
              <div className="w-full rounded-t-md bg-forest-600" style={{ height: `${Math.round(((v - 250) / 100) * 64)}px` }} />
              <span className="text-[11px] text-muted-foreground">{c.weekdays[i]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="text-sm font-semibold text-forest-900">{c.mortalityTitle}</div>
        <ul className="mt-2 divide-y divide-border">
          {c.mortality.map((m, i) => (
            <li key={m.date} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-muted-foreground">{m.date}</span>
              <span>{m.cause}</span>
              <span className="font-semibold text-earth-700">−{MORTALITY_COUNTS[i]}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ChickensSection() {
  return (
    <section id={SECTIONS.chickens} className="scroll-mt-20 overflow-hidden bg-[oklch(0.945_0.035_82)] py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16">
        <Reveal className="min-w-0 lg:order-first">
          <div className="mx-auto max-w-lg lg:max-w-none">
            <FlockCard />
          </div>
        </Reveal>

        <Reveal delay={120} className="min-w-0 max-w-xl">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            {sq.landing.chickens.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/75">
            {sq.landing.chickens.intro}
          </p>
          <ul className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {sq.landing.chickens.tracked.map((t, i) => (
              <li key={t.title} className="flex gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/70 text-earth-700 ring-1 ring-earth-200">
                  {(() => {
                    const Icon = TRACKED_ICONS[i]!;
                    return <Icon className="size-5" strokeWidth={1.8} />;
                  })()}
                </span>
                <div>
                  <div className="font-semibold text-forest-900">{t.title}</div>
                  <div className="text-[0.95rem] leading-snug text-forest-900/70">{t.text}</div>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
