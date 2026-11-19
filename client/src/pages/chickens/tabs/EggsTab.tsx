import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Egg, ShieldAlert } from 'lucide-react';
import { formatDate, sq, todayIso, type FlockDTO } from '@kopeja/shared';
import { CHART, fmt, fmtInt, shortDate, type RangeDays } from '@/components/charts/chartUtils';
import { ChartCard } from '@/components/charts/ChartCard';
import { KpiCard } from '@/components/charts/KpiCard';
import { ProductionChart } from '@/components/charts/ProductionChart';
import { RangeTabs } from '@/components/charts/RangeTabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useEggFlock } from '@/lib/queries';
import { FlockEggQuickEntry } from '@/pages/eggs/FlockEggQuickEntry';

const t = sq.eggs.tab;
const RANGE_LABELS: Record<RangeDays, string> = { 30: sq.eggs.range.d30, 90: sq.eggs.range.d90, 365: sq.eggs.range.d365 };

/** The flock's "Vezët" tab: eggs and laying rate over time, withdrawal warning and a quick entry for today. */
export function EggsTab({ flock }: { flock: FlockDTO }) {
  const [days, setDays] = useState<RangeDays>(30);
  const series = useEggFlock(flock.id, days);
  const today = todayIso();

  const chartData = useMemo(
    () =>
      (series.data?.points ?? []).map((p) => ({
        date: p.date,
        good: p.eggsTotal - p.eggsBroken,
        broken: p.eggsBroken,
        rate: p.ratePct,
      })),
    [series.data],
  );
  const todayPoint = series.data?.points.find((p) => p.date === today);

  if (flock.purpose === 'MEAT') {
    return <EmptyState icon={Egg} title={t.notLayingTitle} description={t.notLayingText} />;
  }
  const active = flock.status === 'ACTIVE' && flock.currentCount > 0;

  return (
    <div className="space-y-5">
      {flock.withdrawalEggsUntil && (
        <div role="alert" className="flex items-start gap-3 rounded-3xl border border-red-200 bg-red-50 p-4 text-red-900">
          <ShieldAlert className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-heading text-lg font-semibold">{t.withdrawalTitle(formatDate(flock.withdrawalEggsUntil))}</p>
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
            <KpiCard
              compact
              label={t.cardAvgRate}
              value={series.data.averageRatePct === null ? '—' : `${fmt(series.data.averageRatePct)} %`}
              hint={t.cardAvgRateHint}
            />
            <KpiCard
              compact
              label={t.cardBest}
              value={series.data.best ? `${fmtInt(series.data.best.eggsTotal)} ${sq.eggs.eggsUnit}` : '—'}
              hint={series.data.best ? formatDate(series.data.best.date) : undefined}
            />
            <KpiCard compact label={t.cardEntries} value={series.data.entries} hint={t.cardEntriesHint(days)} />
          </div>

          <ChartCard
            title={t.chartTitle}
            actions={<RangeTabs value={days} onChange={setDays} labels={RANGE_LABELS} ariaLabel={sq.eggs.range.aria} />}
          >
            {chartData.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">{t.noData}</p>
            ) : (
              <ProductionChart
                data={chartData}
                xKey="date"
                bars={[
                  { key: 'good', label: sq.eggs.legendGood, color: CHART.forestSoft },
                  { key: 'broken', label: sq.eggs.legendBroken, color: CHART.red },
                ]}
                line={{
                  key: 'rate',
                  label: sq.eggs.legendRate,
                  color: CHART.earth,
                  domain: [0, 100],
                  tickSuffix: '%',
                  format: (v) => `${fmt(v)} %`,
                }}
                formatBar={fmtInt}
                xTick={shortDate}
                tooltipTitle={(v) => `${sq.eggs.tooltipDay}: ${formatDate(v)}`}
                tooltipTotalLabel={sq.eggs.tooltipTotal}
                ariaLabel={t.chartAria(days, series.data.entries)}
                height={280}
              />
            )}
          </ChartCard>

          {active && (
            <>
              <FlockEggQuickEntry
                key={todayPoint ? `${todayPoint.eggsTotal}/${todayPoint.eggsBroken}` : 'none'}
                flockId={flock.id}
                initial={{ eggsTotal: todayPoint?.eggsTotal ?? null, eggsBroken: todayPoint?.eggsBroken ?? null }}
              />
              <p className="text-sm">
                <Link to="/pulat/vezet/regjistro" className="font-semibold text-forest-700 underline-offset-4 hover:underline">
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
