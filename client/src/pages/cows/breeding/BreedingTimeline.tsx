import { Link } from 'react-router-dom';
import { Baby, Pencil, Skull, Trash2 } from 'lucide-react';
import {
  CALVING_OUTCOME_LABELS,
  CHECK_RESULT_LABELS,
  GESTATION_DAYS,
  INSEMINATION_TYPE_LABELS,
  SEX_LABELS,
  addDays,
  formatDate,
  formatMoney,
  sq,
  type BreedingEventDTO,
} from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { KIND_ICONS, KIND_TONES, calvesWithoutProfile } from './breedingUtils';

const t = sq.breeding;

interface Props {
  events: BreedingEventDTO[];
  /** Active cows can add, edit and delete; inactive ones are read-only. */
  canEdit: boolean;
  onEdit: (event: BreedingEventDTO) => void;
  onDelete: (event: BreedingEventDTO) => void;
  onCreateProfiles: (event: BreedingEventDTO) => void;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-1">
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium text-foreground">{children}</span>
    </span>
  );
}

function EventDetails({ event, canEdit, onCreateProfiles }: { event: BreedingEventDTO; canEdit: boolean; onCreateProfiles: Props['onCreateProfiles'] }) {
  const missing = calvesWithoutProfile(event);

  if (event.kind === 'INSEMINATION') {
    return (
      <div className="mt-1.5 space-y-1.5 text-sm">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {event.inseminationType && <Fact label={t.timeline.type}>{INSEMINATION_TYPE_LABELS[event.inseminationType]}</Fact>}
          {event.bull && (
            <Fact label={t.timeline.bull}>
              <Link to={`/lopet/${event.bull.id}`} className="text-forest-700 underline-offset-4 hover:underline">
                {event.bull.label}
              </Link>
            </Fact>
          )}
          {!event.bull && event.bullName && <Fact label={t.timeline.bull}>{event.bullName}</Fact>}
          {event.semenCode && <Fact label={t.timeline.semen}>{event.semenCode}</Fact>}
          {event.technician && <Fact label={t.timeline.technician}>{event.technician}</Fact>}
          {event.cost !== null && <Fact label={t.timeline.cost}>{formatMoney(event.cost)}</Fact>}
        </div>
        <p className="text-xs text-muted-foreground">
          {t.timeline.expectedIfPregnant(formatDate(addDays(event.eventDate, GESTATION_DAYS)))}
        </p>
      </div>
    );
  }

  if (event.kind === 'PREGNANCY_CHECK' && event.checkResult) {
    const positive = event.checkResult === 'POSITIVE';
    return (
      <p className="mt-1.5 text-sm">
        <span className="text-muted-foreground">{t.timeline.result}: </span>
        <span
          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
            positive ? 'border-forest-200 bg-forest-100 text-forest-800' : 'border-stone-300 bg-stone-100 text-stone-700'
          }`}
        >
          {CHECK_RESULT_LABELS[event.checkResult]}
        </span>
      </p>
    );
  }

  if (event.kind === 'CALVING') {
    return (
      <div className="mt-1.5 space-y-2 text-sm">
        {event.calvingOutcome && <Fact label={t.timeline.outcome}>{CALVING_OUTCOME_LABELS[event.calvingOutcome]}</Fact>}
        <ul className="space-y-1">
          {event.calves.map((c, i) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {c.bornAlive ? <Baby className="size-4 text-earth-600" /> : <Skull className="size-4 text-stone-500" />}
              <span className="font-medium">
                {t.form.calfN(i + 1)} · {SEX_LABELS[c.sex]}
              </span>
              {!c.bornAlive && <span className="text-muted-foreground">({t.timeline.calfStillborn})</span>}
              {c.cow ? (
                <Link
                  to={`/lopet/${c.cow.id}`}
                  aria-label={`${t.timeline.openProfile}: ${c.cow.earTag}`}
                  className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold hover:underline ${
                    c.cow.earTagIsTemporary ? 'bg-stone-100 text-stone-600 italic' : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {c.cow.earTag}
                </Link>
              ) : c.bornAlive ? (
                <span className="text-muted-foreground">({t.timeline.calfNoProfile})</span>
              ) : null}
            </li>
          ))}
        </ul>
        {canEdit && missing.length > 0 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => onCreateProfiles(event)}>
            <Baby /> {t.calves.createCta(missing.length)}
          </Button>
        )}
      </div>
    );
  }
  return null;
}

/** Breeding events, newest first. Editing or deleting one recalculates the cow's dates on the server. */
export function BreedingTimeline({ events, canEdit, onEdit, onDelete, onCreateProfiles }: Props) {
  return (
    <ol className="relative space-y-4 border-l-2 border-forest-100 pl-6 sm:pl-8">
      {events.map((e) => {
        const Icon = KIND_ICONS[e.kind];
        return (
          <li key={e.id} className="relative">
            <span
              className={`absolute top-3 -left-[2.35rem] grid size-8 place-items-center rounded-full ring-4 ring-background sm:-left-[2.85rem] ${KIND_TONES[e.kind]}`}
            >
              <Icon className="size-4" />
            </span>
            <div className="rounded-2xl border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <div className="min-w-0">
                  <p className="font-semibold text-forest-900">{t.timeline.kindTitle[e.kind]}</p>
                  <time dateTime={e.eventDate} className="text-sm font-medium text-muted-foreground">
                    {formatDate(e.eventDate)}
                  </time>
                </div>
                {canEdit && (
                  <div className="-mt-1 -mr-1.5 flex">
                    <Button type="button" variant="ghost" size="icon" aria-label={t.timeline.editLabel} onClick={() => onEdit(e)}>
                      <Pencil />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" aria-label={t.timeline.deleteLabel} onClick={() => onDelete(e)}>
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
              <EventDetails event={e} canEdit={canEdit} onCreateProfiles={onCreateProfiles} />
              {e.notes && <p className="mt-2 text-sm whitespace-pre-wrap text-muted-foreground">{e.notes}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
