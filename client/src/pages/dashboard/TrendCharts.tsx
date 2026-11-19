import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { addDays, eachDay, formatDate, sq, todayIso } from '@kopeja/shared';
import { CHART, fmt, fmtInt, shortDate } from '@/components/charts/chartUtils';
import { ChartCard } from '@/components/charts/ChartCard';
import { ErrorState } from '@/components/shared/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboardToday } from '@/lib/queries';

const t = sq.dashboard.charts;

interface TipProps {
  active?: boolean;
  payload?: { value?: number | null }[];
  label?: string;
  name: string;
  format: (n: number) => string;
}

function Tip({ active, payload, label, name, format }: TipProps) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined || value === null || !label) return null;
  return (
    <div className="rounded-xl border bg-popover px-3 py-2 text-sm shadow-lift">
      <p className="font-semibold text-forest-900">{formatDate(label)}</p>
      <p className="text-muted-foreground">
        {name}: <span className="font-semibold text-foreground">{format(value)}</span>
      </p>
    </div>
  );
}

/** The last 30 days with gaps for days without data. */
function lastDays(): string[] {
  const today = todayIso();
  return eachDay(addDays(today, -29), today);
}

function Empty({ to }: { to: string }) {
  return (
    <div className="grid h-44 place-items-center rounded-2xl border border-dashed bg-cream-100/60 px-4 text-center">
      <div>
        <p className="text-sm text-muted-foreground">{t.noData}</p>
        <Link to={to} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 underline-offset-4 hover:underline">
          {t.noDataAction}
        </Link>
      </div>
    </div>
  );
}

function ChartSkeleton({ title, description }: { title: string; description: string }) {
  return (
    <ChartCard title={title} description={description}>
      <Skeleton className="h-44 rounded-2xl" aria-busy="true" aria-label={sq.dashboard.loading} />
    </ChartCard>
  );
}

const axis = { fontSize: 11, fill: CHART.axis } as const;

export function MilkTrendChart() {
  const query = useDashboardToday();
  if (query.isPending) return <ChartSkeleton title={t.milkTitle} description={t.milkDesc} />;
  if (query.isError) return <ErrorState message={sq.dashboard.sectionLoadFailed} onRetry={() => void query.refetch()} />;
  const map = new Map(query.data.milk30.map((d) => [d.date, d.totalL]));
  const data = lastDays().map((date) => ({ date, value: map.get(date) ?? null }));
  return (
    <ChartCard title={t.milkTitle} description={t.milkDesc}>
      {query.data.milk30.length === 0 ? (
        <Empty to="/lopet/qumeshti/regjistro" />
      ) : (
        <div role="img" aria-label={t.chartAria(t.milkTitle, query.data.milk30.length)} className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="dash-milk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART.forest} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART.forest} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
              <YAxis width={38} tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => fmtInt(v)} />
              <Tooltip content={(p) => <Tip {...(p as unknown as TipProps)} name={t.milkTooltip} format={(n) => `${fmt(n)} ${t.liters}`} />} />
              <Area type="monotone" dataKey="value" stroke={CHART.forest} strokeWidth={2} fill="url(#dash-milk)" connectNulls dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}

export function EggsTrendChart() {
  const query = useDashboardToday();
  if (query.isPending) return <ChartSkeleton title={t.eggsTitle} description={t.eggsDesc} />;
  if (query.isError) return <ErrorState message={sq.dashboard.sectionLoadFailed} onRetry={() => void query.refetch()} />;
  const map = new Map(query.data.eggs30.map((d) => [d.date, d.eggsTotal]));
  const data = lastDays().map((date) => ({ date, value: map.get(date) ?? null }));
  return (
    <ChartCard title={t.eggsTitle} description={t.eggsDesc}>
      {query.data.eggs30.length === 0 ? (
        <Empty to="/pulat/vezet/regjistro" />
      ) : (
        <div role="img" aria-label={t.chartAria(t.eggsTitle, query.data.eggs30.length)} className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
              <YAxis width={38} tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => fmtInt(v)} />
              <Tooltip cursor={{ fill: CHART.cursor }} content={(p) => <Tip {...(p as unknown as TipProps)} name={t.eggsTooltip} format={(n) => fmtInt(n)} />} />
              <Bar dataKey="value" fill={CHART.earth} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
