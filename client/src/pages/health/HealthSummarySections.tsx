import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bird, CircleCheck, Syringe } from 'lucide-react';
import { formatDate, sq, type AnimalRef, type DueVaccineDTO, type WithdrawalDTO } from '@kopeja/shared';
import { ErrorState } from '@/components/shared/ErrorState';
import { PhotoThumb } from '@/components/shared/PhotoThumb';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cowPhotoUrl, flockPhotoUrl, useHealthSummary } from '@/lib/queries';
import { animalHref } from './healthUtils';

const t = sq.health.page;
const COLLAPSED = 5;

function AnimalCell({ animal, children }: { animal: AnimalRef; children?: ReactNode }) {
  const src = animal.photoId ? (animal.kind === 'cow' ? cowPhotoUrl(animal.photoId, true) : flockPhotoUrl(animal.photoId, true)) : null;
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <PhotoThumb src={src} alt={animal.label} className="size-11 rounded-xl" Fallback={animal.kind === 'flock' ? Bird : undefined} />
      <div className="min-w-0">
        <Link to={animalHref(animal)} className="block truncate font-semibold text-forest-900 underline-offset-4 hover:underline">
          {animal.label}
        </Link>
        {children}
      </div>
    </div>
  );
}

interface SectionProps {
  title: string;
  count: number;
  tone: 'red' | 'amber';
  emptyText: string;
  children: ReactNode[];
}

function Section({ title, count, tone, emptyText, children }: SectionProps) {
  const [all, setAll] = useState(false);
  const shown = all ? children : children.slice(0, COLLAPSED);
  const styles =
    tone === 'red'
      ? { box: 'border-red-200 bg-red-50/50', badge: 'bg-red-600 text-white', title: 'text-red-900' }
      : { box: 'border-amber-200 bg-amber-50/50', badge: 'bg-amber-500 text-white', title: 'text-amber-950' };
  return (
    <section className={`rounded-3xl border p-4 shadow-soft sm:p-5 ${count === 0 ? 'border-border bg-card' : styles.box}`}>
      <header className="mb-3 flex items-center gap-2.5">
        <h2 className={`font-heading text-lg font-semibold ${count === 0 ? 'text-forest-900' : styles.title}`}>{title}</h2>
        <span
          className={`grid min-w-7 place-items-center rounded-full px-2 py-0.5 text-sm font-bold ${count === 0 ? 'bg-forest-100 text-forest-800' : styles.badge}`}
        >
          {count}
        </span>
      </header>
      {count === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CircleCheck className="size-4 text-forest-600" /> {emptyText}
        </p>
      ) : (
        <>
          <ul className="divide-y divide-border/60">{shown}</ul>
          {children.length > COLLAPSED && (
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setAll((v) => !v)}>
              {all ? t.showLess : t.showAll(children.length)}
            </Button>
          )}
        </>
      )}
    </section>
  );
}

interface Props {
  /** "Regjistro vaksinën" on a row opens the record dialog prefilled with that animal and vaccine. */
  onRegister: (row: DueVaccineDTO) => void;
}

function DueRow({ row, onRegister, overdue }: { row: DueVaccineDTO; onRegister: Props['onRegister']; overdue: boolean }) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
      <AnimalCell animal={row.animal}>
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground/80">{row.vaccineName}</span> ·{' '}
          <span className={overdue ? 'font-semibold text-red-700' : ''}>
            {overdue ? t.daysLate(-row.daysUntil) : t.inDays(row.daysUntil)}
          </span>{' '}
          · {t.dueDate(formatDate(row.nextDueDate))}
        </p>
      </AnimalCell>
      <Button size="default" variant={overdue ? 'default' : 'outline'} onClick={() => onRegister(row)} className="w-full sm:w-auto">
        <Syringe /> {sq.health.registerThisVaccine}
      </Button>
    </li>
  );
}

function WithdrawalRow({ row }: { row: WithdrawalDTO }) {
  return (
    <li className="py-3">
      <AnimalCell animal={row.animal}>
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-red-700">{sq.health.product[row.product]}</span> · {t.until(formatDate(row.until))}
        </p>
      </AnimalCell>
    </li>
  );
}

/** "Vaksina të vonuara", "Vaksina në 30 ditët e ardhshme" and "Kafshë nën karencë" (active animals only). */
export function HealthSummarySections({ onRegister }: Props) {
  const query = useHealthSummary();

  if (query.isPending) {
    return (
      <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Duke ngarkuar">
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl" />
        <Skeleton className="h-40 rounded-3xl lg:col-span-2" />
      </div>
    );
  }
  if (query.isError) return <ErrorState message={t.summaryError} onRetry={() => void query.refetch()} />;

  const { overdue, upcoming, withdrawals, counts } = query.data;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title={t.overdue} count={counts.overdue} tone="red" emptyText={t.overdueEmpty}>
        {overdue.map((r) => (
          <DueRow key={r.recordId} row={r} overdue onRegister={onRegister} />
        ))}
      </Section>
      <Section title={t.upcoming} count={counts.upcoming} tone="amber" emptyText={t.upcomingEmpty}>
        {upcoming.map((r) => (
          <DueRow key={r.recordId} row={r} overdue={false} onRegister={onRegister} />
        ))}
      </Section>
      <div className="lg:col-span-2">
        <Section title={t.withdrawals} count={counts.withdrawals} tone="red" emptyText={t.withdrawalsEmpty}>
          {withdrawals.map((w) => (
            <WithdrawalRow key={`${w.product}-${w.animal.kind}-${w.animal.id}`} row={w} />
          ))}
        </Section>
      </div>
    </div>
  );
}
