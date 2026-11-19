import type { LucideIcon } from 'lucide-react';
import { Bird, ClipboardList, Egg, Syringe, Users, Warehouse } from 'lucide-react';
import { Container } from './Container';
import { Thumb } from './MiniDashboard';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

const TRACKED: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Bird, title: 'Tufa', text: 'Emri, raca dhe qëllimi: vezë, mish ose të dyja.' },
  { icon: Users, title: 'Numri i pulave', text: 'Numri fillestar dhe aktual, që përditësohet vetë.' },
  { icon: ClipboardList, title: 'Regjistri i ngordhjeve', text: 'Data, sa pula ngordhën dhe shkaku.' },
  { icon: Egg, title: 'Vezët', text: 'Vezët e mbledhura çdo ditë dhe ecuria javore.' },
  { icon: Syringe, title: 'Ushqimi dhe vaksinat', text: 'Plani i ushqimit dhe vaksinat e tufës.' },
  { icon: Warehouse, title: 'Koteci', text: 'Ku mbahet tufa, me foto dhe shënime.' },
];

const EGGS = [
  { d: 'H', v: 318 },
  { d: 'M', v: 325 },
  { d: 'M', v: 331 },
  { d: 'E', v: 322 },
  { d: 'P', v: 340 },
  { d: 'S', v: 336 },
  { d: 'D', v: 329 },
];

const MORTALITY = [
  { date: '17.11.2026', n: 2, cause: 'Sëmundje' },
  { date: '09.11.2026', n: 1, cause: 'Grabitqar' },
  { date: '28.10.2026', n: 3, cause: 'Sëmundje' },
];

/** Decorative flock profile: current count, egg output and the mortality log. */
function FlockCard() {
  return (
    <div className="rounded-[1.75rem] bg-card p-5 text-card-foreground shadow-lift ring-1 ring-black/5 sm:p-6">
      <div className="flex items-center gap-4">
        <Thumb tone={1} className="size-14 rounded-xl" />
        <div className="min-w-0">
          <div className="font-heading text-2xl leading-none font-semibold text-forest-900">Tufa 1 · Kotec A</div>
          <div className="mt-1.5 text-sm text-muted-foreground">Lohmann Brown · Vezë · blerë më 02.03.2026</div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-forest-50 p-4">
          <div className="text-sm text-muted-foreground">Numri aktual</div>
          <div className="font-heading text-4xl leading-tight font-semibold text-forest-800">414</div>
          <div className="text-xs text-muted-foreground">nga 420 në fillim</div>
        </div>
        <div className="rounded-2xl bg-earth-100 p-4">
          <div className="text-sm text-muted-foreground">Ngordhje gjithsej</div>
          <div className="font-heading text-4xl leading-tight font-semibold text-earth-700">6</div>
          <div className="text-xs text-muted-foreground">1,4% e tufës</div>
        </div>
      </div>

      <div className="mt-5">
        <div className="text-sm font-semibold text-forest-900">Vezë të mbledhura, 7 ditët e fundit</div>
        <div className="mt-3 flex h-28 items-end gap-2" aria-hidden>
          {EGGS.map((e, i) => (
            <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[10px] font-semibold text-forest-800">{e.v}</span>
              <div className="w-full rounded-t-md bg-forest-600" style={{ height: `${Math.round(((e.v - 250) / 100) * 64)}px` }} />
              <span className="text-[11px] text-muted-foreground">{e.d}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="text-sm font-semibold text-forest-900">Regjistri i ngordhjeve</div>
        <ul className="mt-2 divide-y divide-border">
          {MORTALITY.map((m) => (
            <li key={m.date} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-muted-foreground">{m.date}</span>
              <span>{m.cause}</span>
              <span className="font-semibold text-earth-700">−{m.n}</span>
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
            Pulat: ndiqni tufën, jo çdo pulë
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/75">
            Për pulat nuk ju duhen numra individualë. Çdo tufë ka numrin e vet, vendin ku mbahet dhe regjistrin e
            ngordhjeve.
          </p>
          <ul className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {TRACKED.map((t) => (
              <li key={t.title} className="flex gap-3.5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/70 text-earth-700 ring-1 ring-earth-200">
                  <t.icon className="size-5" strokeWidth={1.8} />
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
