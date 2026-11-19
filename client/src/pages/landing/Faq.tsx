import { sq } from '@kopeja/shared';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Container } from './Container';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

export default function Faq() {
  return (
    <section id={SECTIONS.faq} className="scroll-mt-20 bg-cream-50 py-20 sm:py-28">
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal className="max-w-md">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            {sq.landing.faq.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/70">
            {sq.landing.faq.introBefore}
            <a href={`#${SECTIONS.contact}`} className="font-semibold text-forest-700 underline underline-offset-4 hover:text-forest-900">
              {sq.landing.faq.introLink}
            </a>
            {sq.landing.faq.introAfter}
          </p>
        </Reveal>

        <Reveal delay={100} className="min-w-0">
          <Accordion type="single" collapsible className="border-t border-forest-900/15">
            {sq.landing.faq.items.map((f, i) => (
              <AccordionItem key={f.q} value={`q${i}`} className="border-b border-forest-900/15">
                <AccordionTrigger className="items-center gap-4 py-5 font-heading text-lg font-medium text-forest-900 hover:no-underline sm:text-xl">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="pr-10 text-[1.02rem] leading-relaxed text-forest-900/75">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </section>
  );
}
