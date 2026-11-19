import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Milk, Plus } from 'lucide-react';
import { formatDate, sq, todayIso } from '@kopeja/shared';
import {
  CHART,
  fmt,
  monthLabel,
  rangeFrom,
  shortDate,
  shortMonthLabel,
  signed,
  type RangeDays,
} from '@/components/charts/chartUtils';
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
import { useMilkFarm } from '@/lib/queries';

const t = sq.milk.page;
const unit = sq.milk.unit;
const RANGE_LABELS: Record<RangeDays, string> = { 30: sq.milk.range.d30, 90: sq.milk.range.d90, 365: sq.milk.range.d365 };

export function MilkSections() {
  return (
    <SectionTabs
      ariaLabel={sq.milk.sections.ariaLabel}
      items={[
        { to: '/lopet', label: sq.milk.sections.list },
        { to: '/lopet/qumeshti', label: sq.milk.sections.milk },
      ]}
    />
  );
}

export default function MilkPage() {
  usePageTitle(sq.milk.title);
  const [days, setDays] = useState<RangeDays>(30);
  const today = todayIso();
  const query = useMilkFarm(rangeFrom(days, today), today);
  const data = query.data;

  const stats = useMemo(() => {
    const daily = data?.daily ?? [];
    const total = daily.reduce((s, d) => s + d.totalL, 0);
    const best = daily.reduce<(typeof daily)[number] | null>((b, d) => (!b || d.totalL > b.totalL ? d : b), null);
    return { daily, total, average: daily.length ? total / daily.length : null, best, last: daily.at(-1), prev: daily.at(-2) };
  }, [data]);

  const chartData = useMemo(
    () =>
      stats.daily.map((d) => ({
        date: d.date,
        cows: d.source === 'COWS' ? d.totalL : 0,
        manual: d.source === 'MANUAL' ? d.totalL : 0,
      })),
    [stats.daily],
  );
  const hasManual = stats.daily.some((d) => d.source === 'MANUAL');

  const diff = stats.last && stats.prev ? Math.round((stats.last.totalL - stats.prev.totalL) * 10) / 10 : null;
  const monthly = data?.monthly ?? [];

  return (
    <>
      <PageHeader
        title={sq.milk.title}
        description={t.description}
        actions={
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link to="/lopet/qumeshti/regjistro">
              <Plus /> {sq.milk.recordMilk}
            </Link>
          </Button>
        }
      />
      <MilkSections />

      {query.isPending ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-3xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      ) : query.isError || !data ? (
        <ErrorState message={sq.milk.loadError} onRetry={() => query.refetch()} />
      ) : stats.daily.length === 0 && monthly.length === 0 ? (
        <EmptyState
          icon={Milk}
          title={t.emptyTitle}
          description={t.emptyDescription}
          action={
            <Button asChild size="lg">
              <Link to="/lopet/qumeshti/regjistro">
                <Plus /> {sq.milk.recordMilk}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiCard
              label={stats.last?.date === today ? t.kpiTodayPartial : stats.last ? t.kpiLastDay(formatDate(stats.last.date)) : t.kpiToday}
              value={stats.last ? `${fmt(stats.last.totalL)} ${unit}` : '—'}
              delta={
                diff === null
                  ? undefined
                  : { text: t.kpiVsPrev(`${signed(diff)} ${unit}`), direction: diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat', good: diff >= 0 }
              }
            />
            <KpiCard
              label={t.kpiAverage}
              value={stats.average === null ? '—' : `${fmt(stats.average)} ${unit}`}
              hint={t.kpiAverageHint(stats.daily.length)}
            />
            <KpiCard
              label={t.kpiBest}
              value={stats.best ? `${fmt(stats.best.totalL)} ${unit}` : '—'}
              hint={stats.best ? formatDate(stats.best.date) : undefined}
            />
            <KpiCard label={t.kpiTotal} value={`${fmt(stats.total, 0)} ${unit}`} hint={t.kpiTotalHint(stats.daily.length)} />
          </div>

          <ChartCard
            title={t.dailyTitle}
            description={t.dailyDescription(days)}
            actions={<RangeTabs value={days} onChange={setDays} labels={RANGE_LABELS} ariaLabel={sq.milk.range.aria} />}
            footer={hasManual ? t.manualNote : undefined}
          >
            {stats.daily.length === 0 ? (
              <p className="rounded-2xl border border-dashed bg-muted/40 px-4 py-10 text-center text-sm text-muted-foreground">{t.emptyDescription}</p>
            ) : (
              <ProductionChart
                data={chartData}
                xKey="date"
                bars={[
                  { key: 'cows', label: t.legendCows, color: CHART.forest },
                  ...(hasManual ? [{ key: 'manual', label: t.legendManual, color: CHART.earth }] : []),
                ]}
                formatBar={(v) => `${fmt(v)} ${unit}`}
                xTick={shortDate}
                tooltipTitle={(v) => `${t.tooltipDay}: ${formatDate(v)}`}
                hideZero
                ariaLabel={t.dailyAria(days, stats.daily.length)}
              />
            )}
          </ChartCard>

          {monthly.length > 0 && (
            <ChartCard title={t.monthlyTitle} description={t.monthlyDescription}>
              <ProductionChart
                data={monthly.map((m) => ({ month: m.month, total: m.totalL }))}
                xKey="month"
                bars={[{ key: 'total', label: t.tooltipTotal, color: CHART.forest }]}
                formatBar={(v) => `${fmt(v, 0)} ${unit}`}
                xTick={(v) => shortMonthLabel(v, sq.milk.months)}
                tooltipTitle={(v) => `${t.tooltipMonth}: ${monthLabel(v, sq.milk.months)}`}
                ariaLabel={t.monthlyAria}
                height={240}
              />
              <div className="mt-4 overflow-x-auto rounded-2xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{t.tableMonth}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.tableTotal}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.tableDays}</th>
                      <th className="px-3 py-2 text-right font-semibold">{t.tableAverage}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...monthly].reverse().map((m) => (
                      <tr key={m.month} className="border-t">
                        <td className="px-3 py-2 font-medium">{monthLabel(m.month, sq.milk.months)}</td>
                        <td className="px-3 py-2 text-right font-semibold">
                          {fmt(m.totalL, 0)} {unit}
                        </td>
                        <td className="px-3 py-2 text-right">{m.days}</td>
                        <td className="px-3 py-2 text-right">
                          {fmt(m.averagePerDayL)} {unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ChartCard>
          )}
        </div>
      )}
    </>
  );
}
