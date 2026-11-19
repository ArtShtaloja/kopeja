import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Scale, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, sq, type CowDetail, type WeightDTO, type WeightSeriesDTO } from '@kopeja/shared';
import { fmt, signed } from '@/components/charts/chartUtils';
import { ChartCard } from '@/components/charts/ChartCard';
import { KpiCard } from '@/components/charts/KpiCard';
import { WeightChart } from '@/components/charts/WeightChart';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/forms';
import { keys, useWeights } from '@/lib/queries';
import { WeightDialog } from '@/pages/weight/WeightDialog';

const t = sq.weight;

function Gain({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">{t.noGain}</span>;
  const tone = value > 0 ? 'text-forest-600' : value < 0 ? 'text-destructive' : 'text-muted-foreground';
  return <span className={`text-sm font-semibold ${tone}`}>{t.gainPerDay(signed(value, 2))}</span>;
}

/** The cow's "Pesha" tab: weighings, growth chart and average daily gain. */
export function WeightTab({ cow }: { cow: CowDetail }) {
  const qc = useQueryClient();
  const query = useWeights(cow.id);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WeightDTO | null>(null);
  const [deleting, setDeleting] = useState<WeightDTO | null>(null);

  const remove = useMutation({
    mutationFn: (id: number) => api.delete<WeightSeriesDTO>(`/weights/${id}`),
    onSuccess: (series) => {
      qc.setQueryData(keys.weights(cow.id), series);
      void qc.invalidateQueries({ queryKey: keys.cowEvents(cow.id) });
      toast.success(t.deleted);
      setDeleting(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const items = query.data?.items ?? [];
  const newestFirst = useMemo(() => [...items].reverse(), [items]);
  const last = items.at(-1);

  function openAdd() {
    setEditing(null);
    setDialogOpen(true);
  }

  if (query.isPending) return <Skeleton className="h-80 rounded-3xl" />;
  if (query.isError) return <ErrorState message={t.loadError} onRetry={() => query.refetch()} />;
  const series = query.data;

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button size="lg" onClick={openAdd}>
          <Plus /> {t.add}
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Scale}
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button size="lg" onClick={openAdd}>
              <Plus /> {t.add}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <KpiCard compact label={t.cardLast} value={last ? `${fmt(last.weightKg)} kg` : '—'} hint={last ? t.cardLastHint(formatDate(last.weighDate)) : undefined} />
            <KpiCard
              compact
              label={t.cardGain}
              value={series.totalGainKg === null ? '—' : `${signed(series.totalGainKg)} kg`}
              hint={t.cardGainHint(items.length)}
            />
            <KpiCard
              compact
              label={t.cardAvgGain}
              value={series.averageGainPerDay === null ? '—' : `${signed(series.averageGainPerDay, 2)} kg`}
              hint={t.cardAvgGainHint}
            />
          </div>

          <ChartCard title={t.chartTitle} footer={<LegendNote />}>
            <WeightChart
              data={items.map((i) => ({ date: i.weighDate, weightKg: i.weightKg, isEstimated: i.isEstimated }))}
              ariaLabel={t.chartAria(items.length)}
              tooltipDate={t.tooltipDate}
              tooltipWeight={t.tooltipWeight}
              estimatedLabel={t.estimated.toLowerCase()}
            />
          </ChartCard>

          <section className="rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
            <h2 className="mb-3 font-heading text-lg font-semibold text-forest-900">{t.listTitle}</h2>
            <ul className="divide-y">
              {newestFirst.map((w) => (
                <li key={w.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-xl font-semibold text-forest-900">{fmt(w.weightKg)} kg</span>
                      {w.isEstimated && (
                        <Badge variant="outline" className="rounded-full border-earth-300 bg-earth-100 px-2.5 py-0.5 text-xs font-semibold text-earth-700">
                          {t.estimated}
                        </Badge>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(w.weighDate)}
                      {w.notes ? ` · ${w.notes}` : ''}
                    </p>
                  </div>
                  <Gain value={w.gainPerDay} />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t.edit}
                    onClick={() => {
                      setEditing(w);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={t.remove} onClick={() => setDeleting(w)}>
                    <Trash2 className="text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <WeightDialog cowId={cow.id} open={dialogOpen} onOpenChange={setDialogOpen} record={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={t.deleteTitle}
        description={deleting ? t.deleteText(formatDate(deleting.weighDate), fmt(deleting.weightKg)) : undefined}
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </div>
  );
}

function LegendNote() {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block size-3 rounded-full bg-forest-600" aria-hidden="true" /> {t.legendActual}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block size-3 rounded-full border-2 border-forest-600 bg-white" aria-hidden="true" /> {t.legendEstimated}
      </span>
    </span>
  );
}
