import { Link } from 'react-router-dom';
import { Baby, Skull } from 'lucide-react';
import { SEX_LABELS, formatDate, sq, type BreedingEventDTO } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { calvesWithoutProfile } from './breedingUtils';

const t = sq.breeding;

interface Props {
  /** Every breeding event (the calvings are picked out here). */
  events: BreedingEventDTO[];
  canEdit: boolean;
  onCreateProfiles: (event: BreedingEventDTO) => void;
}

/** All calves born from this cow, with links to their profiles. */
export function CalvesSection({ events, canEdit, onCreateProfiles }: Props) {
  const calvings = events.filter((e) => e.kind === 'CALVING' && e.calves.length > 0);
  if (calvings.length === 0) return null;

  // newest calving first
  const sorted = [...calvings].sort((a, b) => b.eventDate.localeCompare(a.eventDate) || b.id - a.id);
  const withoutProfile = sorted.filter((e) => calvesWithoutProfile(e).length > 0);
  const missingTotal = withoutProfile.reduce((n, e) => n + calvesWithoutProfile(e).length, 0);

  return (
    <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold text-forest-900">{t.calves.title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{t.calves.description}</p>
        </div>
        {canEdit && withoutProfile[0] && (
          <Button type="button" onClick={() => onCreateProfiles(withoutProfile[0]!)}>
            <Baby /> {t.actions.createProfiles}
            <span className="ml-1 rounded-full bg-white/25 px-2 text-xs">{missingTotal}</span>
          </Button>
        )}
      </header>

      <ul className="grid gap-2.5 sm:grid-cols-2">
        {sorted.flatMap((e) =>
          e.calves.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl border bg-background p-3">
              <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${c.bornAlive ? 'bg-earth-100 text-earth-700' : 'bg-stone-100 text-stone-500'}`}>
                {c.bornAlive ? <Baby className="size-5" /> : <Skull className="size-5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-forest-900">
                  {SEX_LABELS[c.sex]}
                  <span className="ml-2 font-normal text-muted-foreground">{t.calves.born(formatDate(e.eventDate))}</span>
                </p>
                {c.cow ? (
                  <Link
                    to={`/lopet/${c.cow.id}`}
                    className="mt-0.5 inline-flex flex-wrap items-center gap-1.5 hover:underline"
                    aria-label={`${t.timeline.openProfile}: ${c.cow.earTag}`}
                  >
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                        c.cow.earTagIsTemporary ? 'bg-stone-100 text-stone-600 italic' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {c.cow.earTag}
                    </span>
                    {c.cow.name && <span className="text-sm font-medium text-forest-700">{c.cow.name}</span>}
                    {c.cow.earTagIsTemporary && (
                      <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[0.7rem] font-semibold text-amber-900">
                        {t.calves.noEarTag}
                      </span>
                    )}
                  </Link>
                ) : (
                  <p className="mt-0.5 text-sm text-muted-foreground">{c.bornAlive ? t.calves.noProfile : t.calves.stillborn}</p>
                )}
              </div>
            </li>
          )),
        )}
      </ul>
      {canEdit && missingTotal > 0 && <p className="mt-3 text-sm font-medium text-amber-800">{t.calves.needProfiles(missingTotal)}</p>}
    </section>
  );
}
