import { useState } from 'react';
import { Check } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { EarTag } from './EarTag';
import { Thumb } from './MiniDashboard';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

type Chip = 'ok' | 'soon';
interface Row {
  label: string;
  value: string;
  chip?: Chip;
}

/** Sample data for each tab of the cow profile. Tab names match the real app. */
const TABS: { id: string; label: string; title: string; rows: Row[] }[] = [
  {
    id: 'te-dhenat',
    label: 'Të dhënat',
    title: 'Identiteti i kafshës',
    rows: [
      { label: 'Numri i vathës', value: '0412' },
      { label: 'Raca', value: 'Simental' },
      { label: 'Datëlindja', value: '14.03.2021' },
      { label: 'Nëna', value: '0188' },
      { label: 'Qëllimi', value: 'Qumësht' },
      { label: 'Stalla', value: 'Stalla 2' },
    ],
  },
  {
    id: 'shendeti',
    label: 'Shëndeti',
    title: 'Vaksinat, trajtimet dhe vizitat',
    rows: [
      { label: 'Vaksina BVD', value: '12.10.2026', chip: 'ok' },
      { label: 'Vaksina e etheve aftoze', value: '24.11.2026', chip: 'soon' },
      { label: 'Trajtim për mastit', value: '03.08.2026' },
      { label: 'Vizita e veterinerit', value: '20.05.2026' },
      { label: 'Dokumente të bashkëngjitura', value: '3 skedarë' },
    ],
  },
  {
    id: 'ushqimi',
    label: 'Ushqimi',
    title: 'Plani i ushqimit',
    rows: [
      { label: 'Sanë', value: '8 kg në ditë' },
      { label: 'Silazh', value: '20 kg në ditë' },
      { label: 'Koncentrat', value: '6 kg në ditë' },
      { label: 'Plani i ri fillon', value: '01.12.2026' },
    ],
  },
  {
    id: 'qumeshti',
    label: 'Qumështi',
    title: 'Prodhimi i qumështit',
    rows: [
      { label: 'Sot', value: '24 litra' },
      { label: 'Mesatarja e 7 ditëve', value: '22,5 litra' },
      { label: 'Java e kaluar', value: '158 litra' },
    ],
  },
  {
    id: 'riprodhimi',
    label: 'Riprodhimi',
    title: 'Pllenimi dhe pjellja',
    rows: [
      { label: 'Pllenimi i fundit', value: '28.03.2026' },
      { label: 'Pjellja e pritshme', value: '02.01.2027', chip: 'soon' },
      { label: 'Pjellje të mëparshme', value: '3' },
      { label: 'Viçat', value: '0301, 0356, 0398' },
    ],
  },
  {
    id: 'pesha',
    label: 'Pesha',
    title: 'Matjet e peshës',
    rows: [
      { label: '10.11.2026', value: '612 kg' },
      { label: '10.10.2026', value: '598 kg' },
      { label: '10.09.2026', value: '585 kg' },
    ],
  },
  {
    id: 'dokumentet',
    label: 'Dokumentet',
    title: 'Dokumentet dhe fotot',
    rows: [
      { label: 'Pasaporta e lopës', value: 'PDF' },
      { label: 'Receta e veterinerit', value: '12.10.2026' },
      { label: 'Certifikata e vaksinimit', value: 'PDF' },
      { label: 'Foto', value: '6 foto' },
    ],
  },
  {
    id: 'historia',
    label: 'Historia',
    title: 'Çdo ndodhi në një vijë kohore',
    rows: [
      { label: '10.11.2026', value: 'U regjistrua pesha: 612 kg' },
      { label: '12.10.2026', value: 'Vaksina BVD' },
      { label: '03.08.2026', value: 'Trajtim për mastit' },
      { label: '28.03.2026', value: 'Pllenim' },
    ],
  },
];

const POINTS = [
  'Gjeni çdo kafshë me kërkim, filtra dhe radhitje, edhe kur ka qindra.',
  'Kafshët e shitura ose të ngordhura shkojnë në arkiv. Asnjë kafshë nuk fshihet përgjithmonë.',
  'Bëni foto drejtpërdrejt nga kamera e telefonit.',
];

function Chip({ kind }: { kind: Chip }) {
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-1 text-xs font-semibold',
        kind === 'ok' ? 'bg-forest-100 text-forest-800' : 'bg-[oklch(0.9_0.12_90)] text-[oklch(0.35_0.07_70)]',
      )}
    >
      {kind === 'ok' ? 'E bërë' : 'Së shpejti'}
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
            Lopët: çdo kafshë me historinë e vet
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-cream-100/80">
            Lopët, mëshqerrat, viçat dhe demat kanë secili profilin e vet. Prekni një skedë për të parë çfarë mund të
            ndiqni.
          </p>
          <ul className="mt-7 space-y-3.5">
            {POINTS.map((p) => (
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
              <Thumb tone={0} className="size-16 rounded-xl sm:size-20" />
              <div className="min-w-0 flex-1">
                <div className="font-heading text-2xl leading-none font-semibold text-forest-900">Bora</div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="rounded-full bg-forest-100 px-2.5 py-1 text-forest-800">Lopë</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-secondary-foreground">5 vjeç 8 muaj</span>
                  <span className="rounded-full bg-forest-700 px-2.5 py-1 text-primary-foreground">Aktive</span>
                </div>
              </div>
              <EarTag size="sm" className="shrink-0">
                0412
              </EarTag>
            </div>

            <Tabs value={tab} onValueChange={setTab} className="gap-0">
              <TabsList
                aria-label="Skedat e profilit të lopës"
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
