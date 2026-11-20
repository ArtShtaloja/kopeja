import { useState } from 'react';
import { Check } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { EarTag } from './EarTag';
import { PHOTOS } from './images';
import { PhotoThumb } from './Photo';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

type Chip = 'ok' | 'soon';
interface Row {
  label: string;
  value: string;
  chip?: Chip;
}

/** Sample data for each tab of the cow profile (sq.landing.cows.tabs). Tab names match the real app. */
const TABS = sq.landing.cows.tabs as { id: string; label: string; title: string; rows: Row[] }[];

function Chip({ kind }: { kind: Chip }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 text-xs font-semibold',
        kind === 'ok' ? 'bg-forest-100 text-forest-800' : 'bg-[oklch(0.9_0.12_90)] text-[oklch(0.35_0.07_70)]',
      )}
    >
      {kind === 'ok' ? sq.landing.cows.chips.ok : sq.landing.cows.chips.soon}
    </span>
  );
}

export default function CowsSection() {
  const [tab, setTab] = useState(TABS[0]!.id);

  return (
    <section id={SECTIONS.cows} className="scroll-mt-20 overflow-hidden bg-forest-900 py-20 text-cream-100 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-12">
        <Reveal className="max-w-md">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-cream-50 sm:text-5xl">
            {sq.landing.cows.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-cream-100/80">
            {sq.landing.cows.intro}
          </p>
          <ul className="mt-7 space-y-3.5">
            {sq.landing.cows.points.map((p) => (
              <li key={p} className="flex gap-3 text-[1.02rem] leading-relaxed text-cream-100/90">
                <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-forest-600 text-cream-50">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={120} className="min-w-0">
          <div className="overflow-hidden rounded-[1.75rem] bg-card text-card-foreground shadow-lift ring-1 ring-white/10">
            <div className="flex items-center gap-4 border-b border-border bg-cream-100 p-4 sm:p-5">
              <PhotoThumb photo={PHOTOS.cow} className="size-16 rounded-xl sm:size-20" />
              <div className="min-w-0 flex-1">
                <div className="font-heading text-2xl leading-none font-semibold text-forest-900">{sq.landing.cows.profile.name}</div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">{sq.landing.cows.profile.category}</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">{sq.landing.cows.profile.age}</span>
                  <span className="rounded-full bg-forest-700 px-2.5 py-1 text-primary-foreground">{sq.landing.cows.profile.status}</span>
                </div>
              </div>
              <EarTag size="sm" className="shrink-0">
                0412
              </EarTag>
            </div>

            <Tabs value={tab} onValueChange={setTab} className="gap-0">
              <TabsList
                aria-label={sq.landing.cows.tabsLabel}
                className="h-auto w-full max-w-full justify-start gap-1 overflow-x-auto rounded-none border-b border-border bg-card p-2 group-data-horizontal/tabs:h-auto lg:flex-wrap lg:overflow-x-visible"
              >
                {TABS.map((t) => (
                  <TabsTrigger
                    key={t.id}
                    value={t.id}
                    className="h-10 flex-none rounded-xl px-3.5 text-[0.95rem] text-forest-900/70 lg:px-2.5 data-active:bg-forest-700! data-active:text-primary-foreground! data-active:shadow-none"
                  >
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {TABS.map((t) => (
                <TabsContent key={t.id} value={t.id} className="min-h-[19.5rem] p-5 sm:p-6">
                  <h3 className="font-heading text-xl font-semibold text-forest-900">{t.title}</h3>
                  <dl className="mt-3 divide-y divide-border">
                    {t.rows.map((r) => (
                      <div key={r.label} className="flex items-center justify-between gap-4 py-3">
                        <dt className="text-[0.95rem] text-muted-foreground">{r.label}</dt>
                        <dd className="flex items-center gap-2.5 text-right text-[0.95rem] font-semibold text-forest-900">
                          {r.value}
                          {r.chip ? <Chip kind={r.chip} /> : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
