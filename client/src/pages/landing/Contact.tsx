import type { LucideIcon } from 'lucide-react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { Container } from './Container';
import { Furrows } from './Furrows';
import { Reveal } from './Reveal';
import { CONTACT, SECTIONS } from './content';

const ITEMS: { icon: LucideIcon; label: string; value: string; href?: string }[] = [
  { icon: Phone, label: sq.landing.contact.phoneLabel, value: CONTACT.phone, href: `tel:${CONTACT.phone.replace(/\s/g, '')}` },
  { icon: Mail, label: sq.landing.contact.emailLabel, value: CONTACT.email, href: `mailto:${CONTACT.email}` },
  { icon: MapPin, label: sq.landing.contact.locationLabel, value: CONTACT.location },
];

export default function Contact() {
  return (
    <section id={SECTIONS.contact} className="relative scroll-mt-20 overflow-hidden bg-forest-900 py-20 text-cream-100 sm:py-28">
      <Furrows className="text-forest-600/25" />
      <Container className="relative grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
        <Reveal className="max-w-lg">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-cream-50 sm:text-5xl">
            {sq.landing.contact.title}
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-cream-100/80">
            {sq.landing.contact.intro}
          </p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <span className="text-cream-100/75">{sq.landing.contact.haveAccount}</span>
            <Button asChild size="lg" variant="secondary" className="h-14 px-9 text-base">
              <Link to="/hyr">{sq.landing.contact.login}</Link>
            </Button>
          </div>
        </Reveal>

        <Reveal delay={120} className="min-w-0">
          <ul className="space-y-3">
            {ITEMS.map((it) => {
              const body = (
                <>
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-forest-700 text-forest-100">
                    <it.icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm text-cream-100/65">{it.label}</span>
                    <span className="block text-lg font-semibold break-words text-cream-50 sm:text-xl">{it.value}</span>
                  </span>
                </>
              );
              return (
                <li key={it.label}>
                  {it.href ? (
                    <a
                      href={it.href}
                      className="flex min-h-[4.5rem] items-center gap-4 rounded-2xl bg-forest-800 p-4 outline-none transition-colors hover:bg-forest-700 focus-visible:ring-3 focus-visible:ring-forest-300"
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="flex min-h-[4.5rem] items-center gap-4 rounded-2xl bg-forest-800 p-4">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Reveal>
      </Container>
    </section>
  );
}
