import type { LucideIcon } from 'lucide-react';
import { Baby, BellRing, Beef, Droplets, FileText, QrCode, Syringe, Wheat } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { EarTag } from './EarTag';
import { REMINDER_DEMO, Thumb } from './MiniDashboard';
import { Reveal } from './Reveal';
import { SECTIONS } from './content';

function IconTile({ icon: Icon, dark = false }: { icon: LucideIcon; dark?: boolean }) {
  return (
    <span
      className={cn(
        'grid size-12 shrink-0 place-items-center rounded-2xl',
        dark ? 'bg-forest-700 text-forest-100' : 'bg-forest-100 text-forest-700',
      )}
    >
      <Icon className="size-6" strokeWidth={1.8} />
    </span>
  );
}

/** Decorative QR-like pattern (not a real code). */
function QrArt() {
  const cells = 11;
  // Three 3x3 "finder" corners drawn as rings, a 1-cell quiet gap, then pseudo-random data.
  const last = cells - 1;
  const corner = (x: number, y: number) =>
    (x < 3 && y < 3) || (x > last - 3 && y < 3) || (x < 3 && y > last - 3)
      ? { cx: x < 3 ? 1 : last - 1, cy: y < 3 ? 1 : last - 1 }
      : null;
  const gap = (x: number, y: number) =>
    (x === 3 && y < 4) || (y === 3 && x < 4) ||
    (x === last - 3 && y < 4) || (y === 3 && x > last - 4) ||
    (x === 3 && y > last - 4) || (y === last - 3 && x < 4);
  const data = (x: number, y: number) => !gap(x, y) && (x * 7 + y * 13 + x * y + 2) % 5 < 2;
  return (
    <svg viewBox="0 0 11 11" aria-hidden className="size-20 shrink-0 rounded-lg bg-white p-1.5 text-forest-900 shadow-soft">
      {Array.from({ length: cells * cells }, (_, i) => {
        const x = i % cells;
        const y = Math.floor(i / cells);
        const c = corner(x, y);
        const on = c ? !(x === c.cx && y === c.cy) : data(x, y);
        return on ? <rect key={i} x={x} y={y} width="1" height="1" fill="currentColor" /> : null;
      })}
    </svg>
  );
}

const baseCard = 'h-full rounded-3xl border border-border/80 bg-card p-6 shadow-soft sm:p-7';

export default function Features() {
  const plain: { icon: LucideIcon; title: string; text: string; extra?: 'qr' }[] = [
    {
      icon: Syringe,
      title: 'Vaksinat dhe shëndeti',
      text: 'Regjistroni vaksinat, trajtimet dhe vizitat e veterinerit. Bashkëngjitni dokumentet dhe fotot te kafsha përkatëse.',
    },
    {
      icon: Wheat,
      title: 'Planet e ushqimit',
      text: 'Caktoni çfarë dhe sa ha çdo grup kafshësh, dhe ndryshoni planin kur ndryshon stina.',
    },
    {
      icon: Droplets,
      title: 'Qumështi dhe vezët',
      text: 'Shënoni litrat e qumështit për çdo lopë dhe vezët e mbledhura për çdo tufë. Shihni ecurinë në grafikë.',
    },
    {
      icon: Baby,
      title: 'Mbarështimi dhe pjellja',
      text: 'Pllenimet, datat e pritshme të pjelljes dhe viçat e lindur lidhen vetë me nënën.',
    },
    {
      icon: QrCode,
      title: 'Kodi QR për çdo kafshë',
      text: 'Printoni kodin QR për vathën ose stallën. Skanojeni me telefon dhe hapet menjëherë profili i kafshës.',
      extra: 'qr',
    },
    {
      icon: FileText,
      title: 'Raportet PDF',
      text: 'Shkarkoni raporte të gatshme për veterinerin, inspektorin ose kërkesat për subvencione.',
    },
  ];

  return (
    <section id={SECTIONS.features} className="scroll-mt-20 bg-cream-50 py-20 sm:py-28">
      <Container>
        <Reveal className="max-w-2xl">
          <h2 className="text-4xl leading-[1.08] font-semibold text-balance text-forest-900 sm:text-5xl">
            Gjithçka që ju duhet për fermën
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-forest-900/70">
            Nga numri i vathës te raporti vjetor: çdo gjë ka vendin e vet dhe gjendet me pak prekje.
          </p>
        </Reveal>

        <Reveal className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {/* Large: animal profiles */}
          <article className={cn(baseCard, 'flex flex-col gap-6 overflow-hidden sm:col-span-2 sm:flex-row sm:items-center sm:justify-between')}>
            <div className="max-w-sm">
              <IconTile icon={Beef} />
              <h3 className="mt-5 text-2xl font-semibold text-forest-900">Profilet e kafshëve</h3>
              <p className="mt-2 text-[1.02rem] leading-relaxed text-forest-900/75">
                Çdo lopë ka profilin e vet me foto, numrin e vathës, racën, datëlindjen, nënën dhe babanë. Pulat ndiqen
                si tufa, me numrin aktual dhe regjistrin e ngordhjeve.
              </p>
            </div>
            <div className="flex items-center gap-4 self-start rounded-2xl bg-cream-100 p-4 sm:self-auto">
              <Thumb tone={0} className="size-20 rounded-xl" />
              <div>
                <EarTag size="sm">0412</EarTag>
                <div className="mt-2 font-heading text-lg leading-none font-semibold text-forest-900">Bora</div>
                <div className="mt-1 text-sm text-forest-900/65">Lopë · Simental · 5 vjeç 8 muaj</div>
              </div>
            </div>
          </article>

          {/* Dark: reminders */}
          <article className="relative h-full overflow-hidden rounded-3xl bg-forest-800 p-6 text-cream-100 shadow-lift sm:col-span-2 sm:p-7 lg:col-span-1">
            <IconTile icon={BellRing} dark />
            <h3 className="mt-5 text-2xl font-semibold text-cream-50">Kujtesat në panel</h3>
            <p className="mt-2 text-[1.02rem] leading-relaxed text-cream-100/80">
              Paneli tregon çfarë duhet bërë sot dhe këtë javë.
            </p>
            <ul className="mt-5 space-y-2">
              {REMINDER_DEMO.slice(0, 3).map((r) => (
                <li key={r.title} className="flex items-center gap-3 rounded-xl bg-forest-900/55 px-3 py-2.5 text-sm">
                  <r.icon className="size-4 shrink-0 text-forest-300" />
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  <span className={cn('shrink-0 text-xs font-semibold', r.hot ? 'text-[oklch(0.88_0.14_95)]' : 'text-cream-100/60')}>
                    {r.when}
                  </span>
                </li>
              ))}
            </ul>
          </article>

          {plain.map((f) => (
            <article key={f.title} className={baseCard}>
              <div className="flex items-start justify-between gap-4">
                <IconTile icon={f.icon} />
                {f.extra === 'qr' ? <QrArt /> : null}
              </div>
              <h3 className="mt-5 text-2xl font-semibold text-forest-900">{f.title}</h3>
              <p className="mt-2 text-[1.02rem] leading-relaxed text-forest-900/75">{f.text}</p>
            </article>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
