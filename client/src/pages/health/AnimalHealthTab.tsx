import { useMemo, useState } from 'react';
import { HeartPulse, Pill, Plus, Stethoscope, Syringe } from 'lucide-react';
import { formatDate, sq, todayIso, type HealthKind, type HealthRecordDTO } from '@kopeja/shared';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { ListSkeleton } from '@/components/shared/ListSkeleton';
import { Button } from '@/components/ui/button';
import { useHealthRecords } from '@/lib/queries';
import { HealthRecordCard } from './HealthRecordCard';
import { HealthRecordDialog } from './HealthRecordDialog';
import { WithdrawalBanner } from './WithdrawalBanner';
import { dueState, latestVaccineIds, type AnimalTarget, type WithdrawalEntry } from './healthUtils';

const t = sq.health;
const PAGE = 100;

interface Props {
  animal: AnimalTarget;
  /** Withdrawal end dates currently on the animal (the banner only shows the ones that are still active). */
  withdrawals: WithdrawalEntry[];
}

/** "Shëndeti" tab of a cow or a flock: withdrawal banner, add buttons, vaccine status and the record timeline. */
export function AnimalHealthTab({ animal, withdrawals }: Props) {
  const query = useHealthRecords({ [animal.kind === 'cow' ? 'cowId' : 'flockId']: animal.id, pageSize: PAGE });
  const [dialog, setDialog] = useState<{ open: boolean; kind: HealthKind; record?: HealthRecordDTO }>({
    open: false,
    kind: 'VACCINATION',
  });
  const records = query.data?.items ?? [];
  const latestIds = useMemo(() => latestVaccineIds(records), [records]);
  const today = todayIso();

  const openNew = (kind: HealthKind) => setDialog({ open: true, kind });

  // One chip per vaccine: its newest dose and when the next one is due
  const vaccineChips = records
    .filter((r) => latestIds.has(r.id))
    .map((r) => {
      if (!r.nextDueDate) return { id: r.id, tone: 'grey' as const, text: `${r.vaccineName}` };
      const { state, days } = dueState(r.nextDueDate, today);
      if (state === 'overdue') return { id: r.id, tone: 'red' as const, text: t.tab.overdueChip(r.vaccineName ?? '', -days) };
      if (state === 'soon') return { id: r.id, tone: 'amber' as const, text: t.tab.dueChip(r.vaccineName ?? '', days) };
      return { id: r.id, tone: 'green' as const, text: t.tab.okChip(r.vaccineName ?? '', formatDate(r.nextDueDate)) };
    });
  const chipTone = {
    red: 'border-red-300 bg-red-100 text-red-800',
    amber: 'border-amber-300 bg-amber-100 text-amber-900',
    green: 'border-forest-200 bg-forest-50 text-forest-800',
    grey: 'border-border bg-muted text-muted-foreground',
  } as const;

  return (
    <div className="space-y-5">
      <WithdrawalBanner items={withdrawals} />

      <div className="flex flex-wrap gap-2">
        <Button size="lg" onClick={() => openNew('VACCINATION')}>
          <Syringe /> {t.addVaccine}
        </Button>
        <Button size="lg" variant="outline" onClick={() => openNew('TREATMENT')}>
          <Pill /> {t.addTreatment}
        </Button>
        <Button size="lg" variant="outline" onClick={() => openNew('VET_VISIT')}>
          <Stethoscope /> {t.addVisit}
        </Button>
      </div>

      {query.isPending ? (
        <ListSkeleton rows={3} />
      ) : query.isError ? (
        <ErrorState message={t.tab.errorLoading} onRetry={() => void query.refetch()} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={HeartPulse}
          title={t.tab.emptyTitle}
          description={animal.kind === 'cow' ? t.tab.emptyCow : t.tab.emptyFlock}
          action={
            <Button size="lg" onClick={() => openNew('VACCINATION')}>
              <Plus /> {t.addVaccine}
            </Button>
          }
        />
      ) : (
        <>
          <section className="rounded-3xl border bg-card p-4 shadow-soft">
            <h2 className="mb-2.5 font-heading text-base font-semibold text-forest-900">{t.tab.summaryTitle}</h2>
            {vaccineChips.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.tab.noVaccinesYet}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {vaccineChips.map((c) => (
                  <li
                    key={c.id}
                    className={`rounded-full border px-3 py-1 text-sm font-semibold ${chipTone[c.tone]}`}
                  >
                    {c.text}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-label={t.tab.recordsTitle} className="space-y-3">
            <h2 className="font-heading text-lg font-semibold text-forest-900">{t.tab.recordsTitle}</h2>
            {records.map((r) => (
              <HealthRecordCard
                key={r.id}
                record={r}
                latest={latestIds.has(r.id)}
                onEdit={(rec) => setDialog({ open: true, kind: rec.kind, record: rec })}
              />
            ))}
            {(query.data?.total ?? 0) > PAGE && (
              <p className="text-center text-sm text-muted-foreground">{t.tab.onlyLatest(PAGE)}</p>
            )}
          </section>
        </>
      )}

      <HealthRecordDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        kind={dialog.kind}
        animal={animal}
        record={dialog.record}
      />
    </div>
  );
}
