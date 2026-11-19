import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Milk, ShieldAlert } from 'lucide-react';
import { formatDate, sq, todayIso, type CowDetail } from '@kopeja/shared';
import { CHART, fmt, shortDate, type RangeDays } from '@/components/charts/chartUtils';
import { ChartCard } from '@/components/charts/ChartCard';
import { KpiCard } from '@/components/charts/KpiCard';
import { ProductionChart } from '@/components/charts/ProductionChart';
import { RangeTabs } from '@/components/charts/RangeTabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useMilkCow } from '@/lib/queries';
import { CowMilkQuickEntry } from '@/pages/milk/CowMilkQuickEntry';

const t = sq.milk.tab;
const unit = sq.milk.unit;
const RANGE_LABELS: Record<RangeDays, string> = { 30: sq.milk.range.d30, 90: sq.milk.range.d90, 365: sq.milk.range.d365 };

/** The cow's "Qumështi" tab: production chart, numbers, withdrawal warning and a quick entry for today. */
export function MilkTab({ cow }: { cow: CowDetail }) {
  const milking = cow.sex === 'FEMALE' && (cow.purpose === 'MILK' || cow.purpose === 'BOTH');
  const [days, setDays] = useState<RangeDays>(30);
  const series = useMilkCow(cow.id, days);
  const today = todayIso();

  const chartData = useMemo(
    () => (series.data?.points ?? []).map((p) => ({ date: p.date, morning: p.morningL ?? 0, evening: p.eveningL ?? 0 })),
    [series.data],
  );
  const todayPoint = series.data?.points.find((p) => p.date === today);

  if (!milking) {
    return <EmptyState icon={Milk} title={t.notMilkingTitle} description={t.notMilkingText} />;
  }
  const active = cow.status === 'ACTIVE';

  return (
    <div className="space-y-5">
      {cow.withdrawalMilkUntil && (
        <div role="alert" className="flex items-start gap-3 rounded-3xl border border-red-200 bg-red-50 p-4 text-red-900">
          <ShieldAlert className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-heading text-lg font-semibold">{t.withdrawalTitle(formatDate(cow.withdrawalMilkUntil))}</p>
            <p className="text-sm">{t.withdrawalText}</p>
          </div>
        </div>
      )}
      {!active && <p className="rounded-2xl border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">{t.inactiveNote}</p>}

      {series.isPending ? (
        <Skeleton className="h-80 rounded-3xl" />
      ) : series.isError ? (
        <ErrorState message={t.loadError} onRetry={() => series.refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <KpiCard compact label={t.cardAverage} value={series.data.averageL === null ? '—' : `${fmt(series.data.averageL)} ${unit}`} />
            <KpiCard
              compact
              label={t.cardBest}
              value={series.data.best ? `${fmt(series.data.best.totalL)} ${unit}` : '—'}
              hint={series.data.best ? formatDate(series.data.best.date) : undefined}
            />
            <KpiCard compact label={t.cardEntries} value={series.data.entries} hint={t.cardEntriesHint(days)} />
          </div>

          <ChartCard
            title={t.chartTitle}
            actions={<RangeTabs value={days} onChange={setDays} labels={RANGE_LABELS} ariaLabel={sq.milk.range.aria} />}
          >
            {chartData.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">{t.noData}</p>
            ) : (
              <ProductionChart
                data={chartData}
                xKey="date"
                bars={[
                  { key: 'morning', label: t.legendMorning, color: CHART.forest },
                  { key: 'evening', label: t.legendEvening, color: CHART.earth },
                ]}
                formatBar={(v) => `${fmt(v)} ${unit}`}
                xTick={shortDate}
                tooltipTitle={(v) => `${t.tooltipDay}: ${formatDate(v)}`}
                tooltipTotalLabel={t.tooltipTotal}
                hideZero
                ariaLabel={t.chartAria(days, series.data.entries)}
                height={260}
              />
            )}
          </ChartCard>

          {active && (
            <>
              <CowMilkQuickEntry
                key={todayPoint ? `${todayPoint.morningL}/${todayPoint.eveningL}` : 'none'}
                cowId={cow.id}
                initial={{ morningL: todayPoint?.morningL ?? null, eveningL: todayPoint?.eveningL ?? null }}
              />
              <p className="text-sm">
                <Link to="/lopet/qumeshti/regjistro" className="font-semibold text-forest-700 underline-offset-4 hover:underline">
                  {t.quickLink}
                </Link>
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
