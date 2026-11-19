import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Check, CircleAlert, History, Loader2, MinusCircle, PlusCircle, Trash2, Undo2, Wheat } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, sq, todayIso, type FeedingLogDTO } from '@kopeja/shared';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { useAnimalFeeding } from '@/lib/queries';
import { AssignPlanDialog } from './AssignPlanDialog';
import { ExceptionDialog } from './ExceptionDialog';
import { fmtGrams, fmtKg, useInvalidateFeeding } from './feedingUtils';

const t = sq.feeding;

interface Props {
  kind: 'cow' | 'flock';
  id: number;
  /** "Bardha · XK-10420003" or the flock name. */
  label: string;
  /** False for sold/dead/slaughtered cows and archived or empty flocks: the panel is read-only. */
  active: boolean;
  /** Flocks: current number of hens. */
  hens?: number;
}

const ids = (kind: 'cow' | 'flock', id: number) => ({ cowIds: kind === 'cow' ? [id] : [], flockIds: kind === 'flock' ? [id] : [] });

/** The "Ushqimi" tab of a cow or flock: current plan, one-tap "fed today", exceptions, history. */
export function AnimalFeedingPanel({ kind, id, label, active, hens }: Props) {
  const query = useAnimalFeeding(kind, id);
  const invalidate = useInvalidateFeeding();
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [deleteLog, setDeleteLog] = useState<FeedingLogDTO | null>(null);

  const today = todayIso();
  const data = query.data;
  const todayLog = data?.logs.find((l) => l.kind === 'AS_PLAN' && l.logDate === today);

  const fed = useMutation({
    mutationFn: () => api.post('/feeding/logs/as-planned', { date: today, ...ids(kind, id), all: false }),
    onSuccess: () => {
      toast.success(t.tab.fedResult);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const undo = useMutation({
    mutationFn: () => api.delete(`/feeding/logs/${todayLog!.id}`),
    onSuccess: () => {
      toast.success(t.tab.undoneResult);
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });
  const unassign = useMutation({
    mutationFn: () => api.post('/feeding/unassign', { ...ids(kind, id), endDate: today }),
    onSuccess: () => {
      toast.success(t.tab.removedToast);
      invalidate();
      setRemoveOpen(false);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setRemoveOpen(false);
    },
  });
  const removeLog = useMutation({
    mutationFn: (log: FeedingLogDTO) => api.delete(`/feeding/logs/${log.id}`),
    onSuccess: () => {
      toast.success(t.tab.deletedToast);
      invalidate();
      setDeleteLog(null);
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleteLog(null);
    },
  });

  if (query.isPending) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-52 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
      </div>
    );
  }
  if (query.isError || !data) return <ErrorState message={t.tab.loadError} onRetry={() => void query.refetch()} />;

  const plan = data.current?.plan;
  const chicken = kind === 'flock';
  const asPlanned = data.logs.filter((l) => l.kind === 'AS_PLAN');
  const exceptions = data.logs.filter((l) => l.kind === 'EXCEPTION');

  return (
    <div className="space-y-5">
      {!active && (
        <div role="note" className="flex items-start gap-3 rounded-2xl border border-earth-200 bg-earth-100/60 p-4 text-sm font-medium text-earth-800">
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          {chicken ? t.tab.inactiveFlockNote : t.tab.inactiveNote}
        </div>
      )}

      {/* Current plan */}
      {data.current && plan ? (
        <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
          <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t.tab.currentPlan}</p>
              <h3 className="font-heading text-2xl font-semibold text-forest-900">{plan.name}</h3>
              <p className="text-sm text-muted-foreground">{t.tab.since(formatDate(data.current.startDate))}</p>
            </div>
          </header>

          <ul className="divide-y rounded-2xl border bg-muted/30">
            {plan.items.map((i) => (
              <li key={i.feedTypeId} className="flex items-baseline justify-between gap-3 px-3.5 py-2.5 text-sm">
                <span className="font-medium">{i.feedTypeName}</span>
                <span className="text-right font-semibold text-forest-900">
                  {fmtKg(i.dailyAmount)}
                  {chicken && <span className="ml-1.5 font-normal text-muted-foreground">({fmtGrams(i.dailyAmount)} {t.plans.perHen})</span>}
                </span>
              </li>
            ))}
          </ul>

          {chicken && data.flockDailyTotals && data.flockDailyTotals.length > 0 && (
            <div className="mt-4 rounded-2xl bg-forest-50 p-4">
              <p className="mb-1.5 text-sm font-semibold text-forest-800">{t.tab.flockTotalTitle(hens ?? 0)}</p>
              <ul className="space-y-0.5 text-sm text-forest-900">
                {data.flockDailyTotals.map((row) => (
                  <li key={row.feedTypeName} className="flex justify-between gap-3">
                    <span>{row.feedTypeName}</span>
                    <strong className="tabular-nums">{fmtKg(row.kg)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {active && (
            <div className="mt-5 space-y-3">
              {data.fedToday ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest-300 bg-forest-50 p-3.5">
                  <p className="flex items-center gap-2.5 font-semibold text-forest-800">
                    <span className="grid size-8 place-items-center rounded-full bg-forest-700 text-white">
                      <Check className="size-5" />
                    </span>
                    {t.tab.fedDone}
                  </p>
                  {todayLog && (
                    <Button variant="outline" size="sm" onClick={() => undo.mutate()} disabled={undo.isPending}>
                      {undo.isPending ? <Loader2 className="animate-spin" /> : <Undo2 />} {t.tab.undo}
                    </Button>
                  )}
                </div>
              ) : (
                <Button size="lg" className="h-14 w-full text-base" onClick={() => fed.mutate()} disabled={fed.isPending}>
                  {fed.isPending ? <Loader2 className="animate-spin" /> : <Check />}
                  {fed.isPending ? t.tab.fedBusy : t.tab.fedButton}
                </Button>
              )}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setExceptionOpen(true)}>
                  <PlusCircle /> {t.tab.exceptionButton}
                </Button>
                <Button variant="outline" onClick={() => setAssignOpen(true)}>
                  {t.tab.changePlan}
                </Button>
                <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setRemoveOpen(true)}>
                  {t.tab.removeFromPlan}
                </Button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <EmptyState
          icon={Wheat}
          title={chicken ? t.tab.emptyFlockTitle : t.tab.emptyCowTitle}
          description={t.tab.emptyText}
          action={
            active ? (
              <Button size="lg" onClick={() => setAssignOpen(true)}>
                {t.tab.assignPlan}
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Plan history */}
      <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
        <h3 className="mb-3 flex items-center gap-2 font-heading text-lg font-semibold text-forest-900">
          <History className="size-5 text-forest-700" /> {t.tab.historyTitle}
        </h3>
        {data.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.tab.historyEmpty}</p>
        ) : (
          <ol className="space-y-2">
            {data.history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-2xl border bg-muted/30 px-3.5 py-2.5 text-sm">
                <span className="font-semibold">{h.planName}</span>
                <span className="text-muted-foreground">
                  {t.tab.historyRange(formatDate(h.startDate), h.endDate ? formatDate(h.endDate) : t.tab.historyActive)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Logs */}
      <section className="rounded-3xl border bg-card p-5 shadow-soft sm:p-6">
        <h3 className="mb-4 font-heading text-lg font-semibold text-forest-900">{t.tab.logsTitle}</h3>

        <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t.tab.fedDays}</h4>
        {asPlanned.length === 0 ? (
          <p className="mb-5 text-sm text-muted-foreground">{t.tab.fedDaysEmpty}</p>
        ) : (
          <ul className="mb-5 flex flex-wrap gap-1.5">
            {asPlanned.map((l) => (
              <li key={l.id} className="rounded-full bg-forest-50 px-2.5 py-1 text-xs font-semibold text-forest-800">
                {formatDate(l.logDate).slice(0, 5)}
              </li>
            ))}
          </ul>
        )}

        <h4 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t.tab.exceptionsTitle}</h4>
        {exceptions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.tab.exceptionsEmpty}</p>
        ) : (
          <ul className="space-y-2">
            {exceptions.map((l) => (
              <li key={l.id} className="flex items-start gap-3 rounded-2xl border bg-muted/30 p-3">
                <span className={`mt-0.5 ${l.deltaAmount !== null && l.deltaAmount < 0 ? 'text-earth-600' : 'text-forest-600'}`}>
                  {l.deltaAmount !== null && l.deltaAmount < 0 ? <MinusCircle className="size-5" /> : <PlusCircle className="size-5" />}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold">
                    {formatDate(l.logDate)}
                    {l.deltaAmount !== null && (
                      <>
                        {' · '}
                        {l.feedTypeName ?? ''} {l.deltaAmount > 0 ? '+' : '−'}
                        {fmtKg(Math.abs(l.deltaAmount))} {l.deltaAmount > 0 ? t.tab.more : t.tab.less}
                      </>
                    )}
                  </p>
                  {l.notes && <p className="mt-0.5 text-muted-foreground">{l.notes}</p>}
                </div>
                {active && (
                  <Button variant="ghost" size="icon" aria-label={`${t.common.delete} ${formatDate(l.logDate)}`} onClick={() => setDeleteLog(l)}>
                    <Trash2 className="text-destructive" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ExceptionDialog open={exceptionOpen} onOpenChange={setExceptionOpen} kind={kind} id={id} />
      <AssignPlanDialog open={assignOpen} onOpenChange={setAssignOpen} animal={{ kind, id, label }} />
      <ConfirmDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        title={t.tab.removeTitle}
        description={t.tab.removeText}
        confirmLabel={t.tab.removeConfirm}
        loading={unassign.isPending}
        onConfirm={() => unassign.mutate()}
      />
      <ConfirmDialog
        open={!!deleteLog}
        onOpenChange={(o) => !o && setDeleteLog(null)}
        title={t.tab.deleteLogTitle}
        description={t.tab.deleteLogText}
        confirmLabel={t.common.delete}
        loading={removeLog.isPending}
        onConfirm={() => deleteLog && removeLog.mutate(deleteLog)}
      />
    </div>
  );
}
