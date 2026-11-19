import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Container } from './Container';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

const FAQ = [
  {
    q: 'Për kë është Kopeja?',
    a: 'Për fermerët që mbajnë lopë dhe pula dhe duan t’i kenë shënimet të rregullta: nga ferma familjare me pak lopë deri te ferma me qindra kafshë.',
  },
  {
    q: 'A punon në telefon?',
    a: 'Po. Kopeja është ndërtuar së pari për telefon: butona të mëdhenj, menu në fund të ekranit dhe mundësi për të bërë foto drejtpërdrejt nga kamera. Në kompjuter shfaqet me menu anësore.',
  },
  {
    q: 'A janë të dhënat e mia të sigurta?',
    a: 'Të dhënat tuaja janë private dhe i shihni vetëm ju, pasi të hyni me email dhe fjalëkalim. Fotot dhe dokumentet nuk janë të hapura për askënd tjetër.',
  },
  {
    q: 'A mund të bashkëngjis dokumente dhe foto?',
    a: 'Po. Mund të ngarkoni foto (JPG, PNG, HEIC) dhe dokumente PDF deri në 15 MB për skedar, p.sh. pasaportën e lopës, recetën e veterinerit ose certifikatën e vaksinimit.',
  },
  {
    q: 'Si e marr një llogari?',
    a: 'Kopeja nuk ka regjistrim publik. Llogarinë e krijojmë ne për ju. Na kontaktoni me telefon ose email dhe do t’ju japim të dhënat e hyrjes. Nëse harroni fjalëkalimin, na kontaktoni dhe e rivendosim.',
  },
  {
    q: 'A mund të nxjerr raporte?',
    a: 'Po. Raportet PDF për lopët, vaksinat, qumështin dhe vezët mund të shkarkohen dhe të printohen, p.sh. për veterinerin ose për kërkesat e subvencioneve.',
  },
];

export default function Faq() {
  return (
    <section id={SECTIONS.faq} className="scroll-mt-20 bg-cream-50 py-20 sm:py-28">
      <Container className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <Reveal className="max-w-md">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            Pyetje të shpeshta
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/70">
            Nuk e gjeni përgjigjen? <a href={`#${SECTIONS.contact}`} className="font-semibold text-forest-700 underline underline-offset-4 hover:text-forest-900">Na kontaktoni</a> dhe do t’ju përgjigjemi.
          </p>
        </Reveal>

        <Reveal delay={100} className="min-w-0">
          <Accordion type="single" collapsible className="border-t border-forest-900/15">
            {FAQ.map((f, i) => (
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
