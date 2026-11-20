import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { Container } from './Container';
import { DeviceCluster } from './DeviceMockup';
import { PHOTOS } from './images';
import { Photo } from './Photo';
import { SECTIONS } from './content';

const delay = (ms: number) => ({ ['--kp-delay' as string]: `${ms}ms` });

export default function Hero() {
  return (
    <section className="relative overflow-hidden pt-4 pb-16 sm:pt-8 lg:pb-24">
      <Container className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-10">
        <div className="max-w-[36rem]">
          <h1
            className="kp-rise text-[2.6rem] leading-[1.04] font-semibold text-balance text-forest-900 sm:text-6xl lg:text-[3.4rem] xl:text-[3.75rem]"
            style={delay(0)}
          >
            {sq.landing.hero.title}
          </h1>
          <p className="kp-rise mt-6 max-w-[32rem] text-lg leading-relaxed text-forest-900/75 sm:text-xl" style={delay(120)}>
            {sq.landing.hero.subtitle}
          </p>
          <div className="kp-rise mt-8 flex flex-col gap-3 sm:flex-row" style={delay(240)}>
            <Button asChild size="lg" className="h-14 px-9 text-base">
              <Link to="/hyr">{sq.landing.hero.login}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-14 border-forest-300 bg-transparent px-7 text-base text-forest-900 hover:bg-forest-100"
            >
              <a href={`#${SECTIONS.how}`}>{sq.landing.hero.seeHow}</a>
            </Button>
          </div>
          <ul className="kp-rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] text-forest-900/70" style={delay(360)}>
            {sq.landing.hero.assurances.map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-4 text-forest-600" strokeWidth={3} />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative isolate overflow-hidden rounded-[2rem] bg-forest-800 p-5 pb-6 sm:p-9 sm:pb-10 lg:rounded-[2.5rem] lg:p-10 lg:pb-12">
          {/* The real barn behind the app: a green wash keeps the screens readable and ties the photo to the palette. */}
          <Photo
            photo={PHOTOS.barn}
            alt={sq.landing.images.hero}
            priority
            sizes="(min-width: 1024px) 52vw, 100vw"
            className="absolute inset-0 -z-20 size-full object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-gradient-to-br from-forest-900/68 via-forest-800/50 to-forest-900/74"
          />
          <div className="pointer-events-none absolute -top-24 -right-16 -z-10 size-72 rounded-full bg-forest-600/30 blur-3xl" />
          <DeviceCluster className="relative" />
        </div>
      </Container>
    </section>
  );
}
