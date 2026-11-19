import { useId } from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CHART, fmtInt } from './chartUtils';

export interface BarSeries {
  key: string;
  label: string;
  color: string;
}

export interface LineSeries {
  key: string;
  label: string;
  color: string;
  /** Right-hand axis domain (default 0-100, e.g. percent). */
  domain?: [number, number];
  format: (v: number) => string;
  tickSuffix?: string;
}

type Row = Record<string, unknown>;

interface Props {
  data: Row[];
  xKey: string;
  bars: BarSeries[];
  line?: LineSeries;
  stacked?: boolean;
  formatBar: (v: number) => string;
  /** Y axis labels (plain numbers; the unit is in the tooltip and the legend). Default: whole numbers. */
  formatTick?: (v: number) => string;
  xTick: (v: string) => string;
  tooltipTitle: (v: string) => string;
  tooltipTotalLabel?: string;
  /** Leave zero-valued bar series out of the tooltip (e.g. a series that only applies to some days). */
  hideZero?: boolean;
  ariaLabel: string;
  height?: number;
}

interface TipEntry {
  name?: unknown;
  value?: unknown;
  color?: string;
  dataKey?: unknown;
}

function Tip({
  active,
  payload,
  label,
  props,
}: {
  active?: boolean;
  payload?: readonly TipEntry[];
  label?: unknown;
  props: Props;
}) {
  if (!active || !payload?.length) return null;
  const barKeys = new Set(props.bars.map((b) => b.key));
  const barEntries = payload.filter((p) => barKeys.has(String(p.dataKey)));
  const total = barEntries.reduce((s, p) => s + (typeof p.value === 'number' ? p.value : 0), 0);
  return (
    <div className="rounded-2xl border bg-popover px-3 py-2 text-sm shadow-lift">
      <p className="mb-1 font-semibold text-forest-900">{props.tooltipTitle(String(label))}</p>
      {payload.map((p) =>
        typeof p.value === 'number' && !(props.hideZero && p.value === 0 && barKeys.has(String(p.dataKey))) ? (
          <p key={String(p.dataKey)} className="flex items-center gap-2">
            <span className="inline-block size-2.5 rounded-full" style={{ background: p.color }} aria-hidden="true" />
            <span className="text-muted-foreground">{String(p.name)}:</span>
            <span className="font-semibold">
              {String(p.dataKey) === props.line?.key ? props.line.format(p.value) : props.formatBar(p.value)}
            </span>
          </p>
        ) : null,
      )}
      {props.stacked !== false && barEntries.length > 1 && props.tooltipTotalLabel && (
        <p className="mt-1 border-t pt-1 font-semibold">
          {props.tooltipTotalLabel}: {props.formatBar(total)}
        </p>
      )}
    </div>
  );
}

/**
 * Bars (stacked by default) with an optional line on a second axis. Used for milk, eggs and laying rate.
 * Wrapped in a labelled group so screen readers get a text summary.
 */
export function ProductionChart(props: Props) {
  const { data, xKey, bars, line, stacked = true, xTick, ariaLabel, height = 280 } = props;
  const id = useId();
  const dense = data.length > 120;
  return (
    <div role="group" aria-label={ariaLabel} aria-describedby={id}>
      <p id={id} className="sr-only">
        {ariaLabel}
      </p>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 8, right: line ? 4 : 8, bottom: 0, left: 0 }} barCategoryGap={dense ? 0 : '18%'}>
          <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
          <XAxis
            dataKey={xKey}
            tickFormatter={xTick}
            tick={{ fontSize: 12, fill: CHART.axis }}
            tickLine={false}
            axisLine={false}
            minTickGap={dense ? 40 : 22}
          />
          <YAxis
            yAxisId="left"
            width={48}
            tick={{ fontSize: 12, fill: CHART.axis }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(v: number) => (props.formatTick ?? fmtInt)(v)}
          />
          {line && (
            <YAxis
              yAxisId="right"
              orientation="right"
              width={42}
              domain={line.domain ?? [0, 100]}
              tick={{ fontSize: 12, fill: CHART.axis }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${v}${line.tickSuffix ?? ''}`}
            />
          )}
          <Tooltip cursor={{ fill: CHART.cursor }} content={(p) => <Tip active={p.active} payload={p.payload as readonly TipEntry[]} label={p.label} props={props} />} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          {bars.map((b, i) => (
            <Bar
              key={b.key}
              yAxisId="left"
              dataKey={b.key}
              name={b.label}
              fill={b.color}
              stackId={stacked ? 'stack' : undefined}
              maxBarSize={26}
              radius={stacked && i === bars.length - 1 ? [3, 3, 0, 0] : [3, 3, 0, 0]}
              isAnimationActive={false}
            />
          ))}
          {line && (
            <Line
              yAxisId="right"
              type="monotone"
              dataKey={line.key}
              name={line.label}
              stroke={line.color}
              strokeWidth={2.5}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
