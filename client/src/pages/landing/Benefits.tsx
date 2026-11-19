import { Container } from './Container';
import { Reveal } from './Reveal';
import { useCountUp, useReveal } from './useReveal';

interface Benefit {
  /** Number that counts up, or a fixed label such as "24/7". */
  count?: number;
  fixed?: string;
  unit?: string;
  title: string;
  text: string;
}

const BENEFITS: Benefit[] = [
  {
    count: 0,
    title: 'fletore të humbura',
    text: 'Të dhënat ruhen në llogarinë tuaj. Nuk lagen, nuk grisen dhe nuk harrohen në stallë.',
  },
  {
    count: 100,
    unit: '%',
    title: 'e dokumenteve në një vend',
    text: 'Pasaportat, recetat dhe fotot janë të lidhura me kafshën përkatëse.',
  },
  {
    count: 3,
    unit: ' sek',
    title: 'për të gjetur një lopë',
    text: 'Shkruani numrin e vathës ose emrin dhe profili hapet menjëherë, edhe kur keni shumë kafshë.',
  },
  {
    fixed: '24/7',
    title: 'nga telefoni',
    text: 'Në stallë, në fushë ose në shtëpi. Mjafton interneti.',
  },
];

function Row({ b, active }: { b: Benefit; active: boolean }) {
  const n = useCountUp(b.count ?? 0, active);
  return (
    <div className="grid items-baseline gap-x-8 gap-y-2 border-t border-forest-900/15 py-7 sm:grid-cols-[13rem_1fr] sm:py-8">
      <div className="font-heading text-6xl leading-none font-semibold tracking-tight text-forest-700 tabular-nums sm:text-7xl">
        {b.fixed ?? n}
        {b.unit ? <span className="text-3xl text-forest-600 sm:text-4xl">{b.unit}</span> : null}
      </div>
      <div>
        <h3 className="font-sans text-xl font-semibold text-forest-900" style={{ letterSpacing: 0 }}>
          {b.title}
        </h3>
        <p className="mt-1.5 max-w-md text-[1.02rem] leading-relaxed text-forest-900/70">{b.text}</p>
      </div>
    </div>
  );
}

/** Ledger-style rows: the tidy counterpart to the scraps of paper in the problem section. */
export default function Benefits() {
  const { ref, visible } = useReveal<HTMLDivElement>(0.3);
  return (
    <section className="bg-cream-100 py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal className="max-w-md lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            Më pak merak, më shumë kohë për fermën
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/70">
            Rregulli nuk është qëllim në vetvete. Qëllimi është të dini gjithmonë ku është çdo gjë.
          </p>
        </Reveal>

        <div ref={ref} className="border-b border-forest-900/15">
          {BENEFITS.map((b) => (
            <Row key={b.title} b={b} active={visible} />
          ))}
        </div>
      </Container>
    </section>
  );
}
