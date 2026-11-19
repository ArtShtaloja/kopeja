import { CalendarClock, CalendarHeart, Droplets, Flame } from 'lucide-react';
import { diffDays, formatDate, sq, todayIso, type BreedingStatusDTO } from '@kopeja/shared';
import { STATUS_STYLES, statusHint, statusLabel } from './breedingUtils';

const t = sq.breeding;

function relative(days: number): string {
  if (days === 0) return t.cards.today;
  return days > 0 ? t.cards.inDays(days) : t.cards.daysAgo(-days);
}

interface CardProps {
  icon: React.ReactNode;
  label: string;
  value: string | null;
  note?: React.ReactNode;
  tone?: 'normal' | 'alert';
}

function DateCard({ icon, label, value, note, tone = 'normal' }: CardProps) {
  return (
    <div className={`rounded-2xl border p-4 ${tone === 'alert' ? 'border-red-200 bg-red-50' : 'bg-card'}`}>
      <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        <span className="text-forest-700">{icon}</span>
        {label}
      </p>
      <p className="mt-1.5 font-heading text-2xl font-semibold text-forest-900">{value ?? t.cards.notAvailable}</p>
      {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}

/** Big status badge and the four automatic dates (expected calving, dry-off, next heat, last heat). */
export function BreedingStatusHeader({ status }: { status: BreedingStatusDTO }) {
  const today = todayIso();
  const display = status.displayStatus;

  const calvingDays = status.daysToCalving;
  const calvingNote = status.expectedCalvingDate ? (
    <>
      {calvingDays !== null && (
        <span className={calvingDays < 0 ? 'font-semibold text-red-700' : ''}>
          {calvingDays < 0 ? t.cards.overdue(-calvingDays) : relative(calvingDays)}
        </span>
      )}
      {status.state === 'INSEMINATED' && <span className="block text-amber-800">{t.cards.unconfirmed}</span>}
    </>
  ) : (
    t.cards.noCalvingYet
  );

  const dryDays = status.dryOffDate ? diffDays(today, status.dryOffDate) : null;
  const dryNote = status.dryOffDate ? (dryDays !== null && dryDays < 0 ? `${t.cards.alreadyDry} · ${relative(dryDays)}` : relative(dryDays ?? 0)) : t.cards.noDryOffYet;

  const heatDays = status.nextHeatDate ? diffDays(today, status.nextHeatDate) : null;
  const heatNote = status.nextHeatDate ? relative(heatDays ?? 0) : status.state === 'PREGNANT' ? t.cards.noHeatExpected : t.cards.nextHeatHint;

  return (
    <section className="space-y-4" aria-label={t.tab.title}>
      <div className="flex flex-col items-start gap-2 rounded-3xl border bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:gap-3 sm:p-5">
        <span className={`inline-flex items-center rounded-full border px-4 py-1.5 text-lg font-bold ${STATUS_STYLES[display ?? 'none']}`}>
          {statusLabel(display)}
        </span>
        <p className="min-w-0 text-sm text-muted-foreground sm:flex-1">{statusHint(display)}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DateCard
          icon={<CalendarHeart className="size-4" />}
          label={t.cards.expectedCalving}
          value={status.expectedCalvingDate ? formatDate(status.expectedCalvingDate) : null}
          note={calvingNote}
          tone={calvingDays !== null && calvingDays < 0 ? 'alert' : 'normal'}
        />
        <DateCard
          icon={<Droplets className="size-4" />}
          label={t.cards.dryOff}
          value={status.dryOffDate ? formatDate(status.dryOffDate) : null}
          note={dryNote}
        />
        <DateCard
          icon={<CalendarClock className="size-4" />}
          label={t.cards.nextHeat}
          value={status.nextHeatDate ? formatDate(status.nextHeatDate) : null}
          note={heatNote}
        />
        <DateCard
          icon={<Flame className="size-4" />}
          label={t.cards.lastHeat}
          value={status.lastHeatDate ? formatDate(status.lastHeatDate) : null}
          note={status.lastHeatDate ? t.cards.daysAgo(Math.max(0, diffDays(status.lastHeatDate, today))) : undefined}
        />
      </div>
    </section>
  );
}
