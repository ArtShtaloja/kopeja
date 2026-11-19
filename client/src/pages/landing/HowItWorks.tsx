import { cn } from '@/lib/utils';
import { Container } from './Container';
import { EarTag } from './EarTag';
import { SECTIONS } from './content';
import { useReveal } from './useReveal';

const STEPS = [
  {
    title: 'Hyni në llogarinë tuaj',
    text: 'Llogarinë e krijojmë ne për ju. Shkruani email-in dhe fjalëkalimin dhe hyni nga telefoni ose kompjuteri.',
  },
  {
    title: 'Shtoni kafshët',
    text: 'Shkruani numrin e vathës, shtoni një foto dhe datëlindjen. Një lopë shtohet për më pak se një minutë.',
  },
  {
    title: 'Ndiqni fermën çdo ditë',
    text: 'Regjistroni vaksinat, qumështin dhe vezët. Kujtesat në panel ju tregojnë çfarë duhet bërë.',
  },
] as const;

/** A true sequence, so the ear tags carry real step numbers. They swing in once when scrolled to. */
export default function HowItWorks() {
  const { ref, visible } = useReveal<HTMLOListElement>(0.25);

  return (
    <section id={SECTIONS.how} className="scroll-mt-20 bg-cream-100 py-20 sm:py-28">
      <Container>
        <div className="max-w-2xl">
          <h2 className="text-4xl leading-[1.08] font-semibold text-forest-900 sm:text-5xl">Si funksionon</h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/70">Tri hapa dhe jeni gati.</p>
        </div>

        <ol ref={ref} className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {/* Cord the tags hang from: vertical on phones, horizontal from md up */}
          <span aria-hidden className="absolute top-4 bottom-4 left-[2.1rem] border-l-2 border-dashed border-forest-300 md:hidden" />
          <span aria-hidden className="absolute top-[1.1rem] right-0 left-0 hidden border-t-2 border-dashed border-forest-300 md:block" />

          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex gap-5 md:flex-col md:gap-0">
              <div
                className={cn('relative z-10 shrink-0 self-start', visible ? 'kp-swing' : 'opacity-0')}
                style={{ ['--kp-delay' as string]: `${i * 240}ms` }}
              >
                <EarTag className="min-w-[4.5rem]">{i + 1}</EarTag>
              </div>
              <div className="md:mt-7">
                <h3 className="text-2xl font-semibold text-forest-900">{s.title}</h3>
                <p className="mt-2 max-w-sm text-[1.02rem] leading-relaxed text-forest-900/75">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
