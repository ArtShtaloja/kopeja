import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bird, Egg, Plus } from 'lucide-react';
import { formatDate, sq, todayIso, type FlockDTO } from '@kopeja/shared';
import { CHART, fmt, fmtInt, rangeFrom, shortDate, signed, type RangeDays } from '@/components/charts/chartUtils';
import { ChartCard } from '@/components/charts/ChartCard';
import { KpiCard } from '@/components/charts/KpiCard';
import { ProductionChart } from '@/components/charts/ProductionChart';
import { RangeTabs } from '@/components/charts/RangeTabs';
import { EmptyState } from '@/components/shared/EmptyState';
import { ErrorState } from '@/components/shared/ErrorState';
import { PageHeader } from '@/components/shared/PageHeader';
import { SectionTabs } from '@/components/shared/SectionTabs';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useEggFarm, useEggFlock, useFlockList } from '@/lib/queries';
import { rateHint } from './eggUtils';

const t = sq.eggs.page;
const RANGE_LABELS: Record<RangeDays, string> = { 30: sq.eggs.range.d30, 90: sq.eggs.range.d90, 365: sq.eggs.range.d365 };

export function EggSections() {
  return (
    <SectionTabs
      ariaLabel={sq.eggs.sections.ariaLabel}
      items={[
        { to: '/pulat', label: sq.eggs.sections.flocks },
        { to: '/pulat/vezet', label: sq.eggs.sections.eggs },
      ]}
    />
  );
}

/** Average laying rate of one flock over the last 30 days, with a bar and a link to the flock's Vezët tab. */
function FlockRateRow({ flock }: { flock: FlockDTO }) {
  const series = useEggFlock(flock.id, 30);
  const rate = series.data?.averageRatePct ?? null;
  const hint = rate === null ? null : rateHint(rate);
  return (
    <li>
      <Link
        to={`/pulat/${flock.id}?tab=vezet`}
        className="flex items-center gap-3 rounded-2xl border bg-card p-3 transition-colors hover:bg-muted/50 active:bg-muted"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-cream-200 text-earth-500">
          <Bird className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-forest-900">{flock.name}</p>
          <p className="text-xs text-muted-foreground">{t.hensOf(flock.currentCount)}</p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="presentation">
            <div className="h-full rounded-full bg-forest-500" style={{ width: `${Math.min(100, rate ?? 0)}%` }} />
          </div>
        </div>
        <div className="text-right">
          {series.isPending ? (
            <Skeleton className="h-6 w-14" />
          ) : rate === null ? (
            <p className="text-sm text-muted-foreground">{t.noRate}</p>
          ) : (
            <>
              <p className="font-heading text-xl font-semibold text-forest-900">{fmt(rate)} %</p>
              {hint && <p className={`text-xs font-semibold ${hint.tone}`}>{hint.label}</p>}
            </>
          )}
        </div>
      </Link>
    </li>
  );
}

export default function EggsPage() {
  usePageTitle(sq.eggs.title);
  const [days, setDays] = useState<RangeDays>(30);
  const today = todayIso();
  const query = useEggFarm(rangeFrom(days, today), today);
  const flocks = useFlockList({ status: 'ACTIVE', pageSize: 50 });

  const daily = query.data?.daily ?? [];
  const stats = useMemo(() => {
    const total = daily.reduce((s, d) => s + d.eggsTotal, 0);
    const best = daily.reduce<(typeof daily)[number] | null>((b, d) => (!b || d.eggsTotal > b.eggsTotal ? d : b), null);
    return { total, average: daily.length ? total / daily.length : null, best, last: daily.at(-1), prev: daily.at(-2) };
  }, [daily]);
  const chartData = useMemo(
    () => daily.map((d) => ({ date: d.date, good: d.eggsTotal - d.eggsBroken, broken: d.eggsBroken })),
    [daily],
  );
  const diff = stats.last && stats.prev ? stats.last.eggsTotal - stats.prev.eggsTotal : null;
  const layingFlocks = (flocks.data?.items ?? []).filter((f) => f.currentCount > 0 && (f.purpose === 'EGGS' || f.purpose === 'BOTH'));

  return (
    <>
      <PageHeader
        title={sq.eggs.title}
        description={t.description}
        actions={
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/pulat/vezet/regjistro">
              <Plus /> {sq.eggs.recordEggs}
            </Link>
          </Button>
        }
      />
      <EggSections />

      {query.isPending ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      ) : query.isError ? (
        <ErrorState message={sq.eggs.loadError} onRetry={() => query.refetch()} />
      ) : daily.length === 0 && layingFlocks.length === 0 ? (
        <EmptyState
          icon={Egg}
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button asChild size="lg">
              <Link to="/pulat/vezet/regjistro">
                <Plus /> {sq.eggs.recordEggs}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard
              label={stats.last?.date === today ? t.kpiTodayPartial : stats.last ? t.kpiLastDay(formatDate(stats.last.date)) : t.kpiToday}
              value={stats.last ? `${fmtInt(stats.last.eggsTotal)} ${sq.eggs.eggsUnit}` : '—'}
              delta={
                diff === null
                  ? undefined
                  : { text: t.kpiVsPrev(signed(diff, 0)), direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat', good: diff >= 0 }
              }
            />
            <KpiCard
              label={t.kpiAverage}
              value={stats.average === null ? '—' : `${fmtInt(stats.average)} ${sq.eggs.eggsUnit}`}
              hint={t.kpiAverageHint(daily.length)}
            />
            <KpiCard
              label={t.kpiBest}
              value={stats.best ? `${fmtInt(stats.best.eggsTotal)} ${sq.eggs.eggsUnit}` : '—'}
              hint={stats.best ? formatDate(stats.best.date) : undefined}
            />
            <KpiCard label={t.kpiTotal} value={fmtInt(stats.total)} hint={t.kpiTotalHint(daily.length)} />
          </div>

          <ChartCard
            title={t.dailyTitle}
            description={t.dailyDescription(days)}
            actions={<RangeTabs value={days} onChange={setDays} labels={RANGE_LABELS} ariaLabel={sq.eggs.range.aria} />}
          >
            {daily.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">{t.emptyDescription}</p>
            ) : (
              <ProductionChart
                data={chartData}
                xKey="date"
                bars={[
                  { key: 'good', label: sq.eggs.legendGood, color: CHART.forest },
                  { key: 'broken', label: sq.eggs.legendBroken, color: CHART.red },
                ]}
                formatBar={fmtInt}
                xTick={shortDate}
                tooltipTitle={(v) => `${sq.eggs.tooltipDay}: ${formatDate(v)}`}
                tooltipTotalLabel={sq.eggs.tooltipTotal}
                ariaLabel={t.dailyAria(days, daily.length)}
              />
            )}
          </ChartCard>

          <ChartCard title={t.flocksTitle} description={t.flocksDescription}>
            {flocks.isPending ? (
              <Skeleton className="h-24 rounded-2xl" />
            ) : layingFlocks.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.noFlocks}</p>
            ) : (
              <ul className="space-y-2.5">
                {layingFlocks.map((f) => (
                  <FlockRateRow key={f.id} flock={f} />
                ))}
              </ul>
            )}
          </ChartCard>
        </div>
      )}
    </>
  );
}
